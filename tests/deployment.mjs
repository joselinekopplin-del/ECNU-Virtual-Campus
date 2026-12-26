/** Static deployment smoke test under a non-root path as used on Pages. No internet traffic. */
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { openBrowser } from './browser.mjs'
import { strict as assert } from 'node:assert'
const dir = resolve('dist'),
  mount = '/ECNU-Virtual-Campus/'
const result = { mount, offOrigin: [], missing: [], requested: 0, ready: false, worker: false, ok: false }
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ktx2': 'image/ktx2',
  '.svg': 'image/svg+xml',
}
const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost/')
  const p = resolve(dir, decodeURIComponent(u.pathname.slice(mount.length)) || 'index.html')
  if (
    !u.pathname.startsWith(mount) ||
    !p.startsWith(dir + sep) ||
    !existsSync(p) ||
    !statSync(p).isFile()
  ) {
    res.writeHead(404)
    res.end()
    result.missing.push(u.pathname)
    return
  }
  result.requested++
  if (/detail\.worker-.+js$/.test(p)) result.worker = true
  res.setHeader('Content-Type', types[extname(p)] || 'application/octet-stream')
  res.end(readFileSync(p))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const { page, version, errors, warnings, browser } = await openBrowser('edge', [1440, 900])
const base = 'http://127.0.0.1:' + server.address().port
try {
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== base) {
      result.offOrigin.push(url.href)
      return route.abort()
    }
    return route.continue()
  })
  await page.goto(base + mount + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  result.ready = true
  await page.locator('#quick [data-go="w544282891"]').click()
  await page.waitForFunction(() =>
    window.__campus.models.pairs.some(p => p.name === 'library' && p.near?.visible),
  )
  await page.locator('#images img').evaluate(img => img.decode())
  await page.locator('[data-do="directions"]').click()
  await page.waitForFunction(() => window.__campus.trail.route?.length > 50)
  result.routeLength = await page.evaluate(() => window.__campus.trail.route.length)
  await page.goto(base + mount + 'credits.html')
  await page.waitForSelector('section img')
  result.photoCredits = await page.locator('section img').count()
  assert(
    result.photoCredits === 11 &&
      result.ready &&
      result.worker &&
      !errors.length &&
      !result.missing.length &&
      !result.offOrigin.length,
  )
  result.ok = true
} finally {
  result.errors = errors
  result.warnings = warnings
  result.browser = version
  mkdirSync('docs/measurements', { recursive: true })
  writeFileSync('docs/measurements/subpath.json', JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result).slice(0, 380))
  await browser.close()
  server.close()
}
