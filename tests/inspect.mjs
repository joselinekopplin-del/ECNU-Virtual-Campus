import { openBrowser, baseURL } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const args = process.argv.slice(2)
const targets = args.length ? args : ['home']
const base = baseURL + '?inspect=1'
const { page, browser, errors, warnings, gl } = await openBrowser(
  process.env.ENGINE || 'edge',
  [+(process.env.WIDTH || 1500), +(process.env.HEIGHT || 950)],
  process.env.TOUCH === 'yes',
)
const out = process.env.OUT || '.tmp/run'
mkdirSync(out, { recursive: true })
try {
  const t = Date.now()
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 45000 })
  try {
    await page.waitForFunction(() => window.__campus?.ready || document.querySelector('.failed'), null, {
      timeout: 40000,
    })
  } catch {}
  const ready = await page.evaluate(() => !!window.__campus?.ready)
  console.log('ready', ready, 'after', (Date.now() - t) / 1000, 's', gl?.renderer)
  if (!ready || errors.length) {
    await page.screenshot({ path: out + '/fail.png' })
    console.log(await page.locator('body').innerText())
    if (!ready) throw Error('init failed')
  }
  await page.waitForTimeout(2900)
  for (const name of targets) {
    const [id, preset] = name.split('~')
    await page.evaluate(
      ([id, preset]) => {
        const a = window.__campus
        if (id === 'home') a.controls.overview()
        else if (id === 'top') a.controls.top()
        else if (id === 'walk') a.controls.switchMode('walk')
        else if (id === 'tour') a.controls.beginTour(['southgate', 'w544282891', 'westgate'])
        else if (a.data.byId.has(id)) a.go(a.data.byId.get(id), preset?.includes('near'))
        else throw Error('Unknown site ' + id)
        if (preset?.includes('dusk')) a.options.hour = 18
        if (preset?.includes('night')) a.options.hour = 21
        if (preset?.includes('day')) a.options.hour = 15.5
      },
      [id, preset],
    )
    await page.waitForFunction(() => !window.__campus.controls.transitioning, null, { timeout: 12000 })
    await page.waitForTimeout(850)
    let stats = await page.evaluate(() => ({
      ...window.__campus.stats,
      pending: window.__campus.models.pending,
      loc: window.__campus.controls.camera.position.toArray().map(Math.round),
    }))
    console.log(name, JSON.stringify(stats))
    await page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 94 })
  }
} finally {
  writeFileSync(out + '/log.json', JSON.stringify({ errors, warnings }, null, 2))
  console.log(
    'warnings',
    warnings.length,
    warnings.slice(0, 3).map(v => v.slice(0, 200)),
    'errors',
    errors.length,
  )
  await browser.close()
}
