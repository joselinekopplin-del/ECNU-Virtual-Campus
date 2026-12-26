/** Run in project root with the public/ assets ready. Uses an isolated browser. */
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const root = resolve('public')
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  if (url.pathname === '/') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end('<!doctype html><link rel="icon" href="data:,"><title>Campus model export</title>')
    return
  }
  const path = resolve(root, '.' + decodeURIComponent(url.pathname))
  if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404)
    res.end()
    return
  }
  if (path.endsWith('.webp')) res.setHeader('Content-Type', 'image/webp')
  res.end(readFileSync(path))
})
const compiled = await build({
  entryPoints: ['scripts/freeze.ts'],
  platform: 'browser',
  target: 'es2022',
  define: { 'import.meta.env.BASE_URL': '"./"' },
  bundle: true,
  format: 'iife',
  write: false,
  logLevel: 'error',
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
})
try {
  const tab = await browser.newPage({ acceptDownloads: true })
  tab.on('pageerror', e => console.log('pageerror', e.message))
  tab.on('console', m => {
    if (m.type() === 'error') console.log('error', m.text().slice(0, 130))
  })
  await tab.goto('http://127.0.0.1:' + server.address().port + '/')
  await tab.addScriptTag({ content: compiled.outputFiles[0].text })
  const [download, result] = await Promise.all([
    tab.waitForEvent('download', { timeout: 240000 }),
    tab.evaluate(() => window.freezeCampus()),
  ])
  mkdirSync('models', { recursive: true })
  const target = 'models/ECNU-Minhang.glb'
  await download.saveAs(target)
  if (statSync(target).size !== result.bytes) throw Error('Incomplete export')
  console.log(JSON.stringify(result))
  writeFileSync('models/ECNU-Minhang.json', JSON.stringify(result, null, 2))
} finally {
  await browser.close()
  server.close()
}
