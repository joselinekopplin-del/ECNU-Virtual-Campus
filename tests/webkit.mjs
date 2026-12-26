/** Supplemental desktop WebKit smoke test. It is not an iPad or macOS Safari result. */
import { webkit } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const root = process.env.OUT || '.tmp/webkit-sample'
const base = process.env.BASE_URL || 'http://127.0.0.1:5188/'
const result = {
  runtime: 'Windows Playwright WebKit',
  device: '1024 x 768 CSS pixels, touch emulation',
  browser: null,
  renderer: null,
  load: false,
  steps: [],
  warnings: [],
  errors: [],
}
mkdirSync(root, { recursive: true })
let browser
try {
  browser = await webkit.launch({ headless: true, timeout: 20000 })
  result.browser = browser.version()
  const p = await browser.newPage({
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    locale: 'zh-CN',
  })
  p.on('console', msg => {
    if (msg.type() === 'warning') result.warnings.push(msg.text().slice(0, 250))
    if (msg.type() === 'error') result.errors.push(msg.text().slice(0, 400))
  })
  p.on('pageerror', e => result.errors.push(e.message))
  result.renderer = await p.evaluate(() => {
    const g = document.createElement('canvas').getContext('webgl2')
    if (!g) return null
    const ext = g.getExtension('WEBGL_debug_renderer_info')
    return g.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : g.RENDERER)
  })
  console.log('WebKit', result.browser, result.renderer)
  if (result.renderer) {
    await p.goto(base + '?inspect=1', { timeout: 60000 })
    await p.waitForFunction(() => window.__campus?.ready || document.querySelector('.failed'), null, {
      timeout: 90000,
    })
    result.load = await p.evaluate(() => !!window.__campus?.ready)
    await p.waitForTimeout(3400)
    await p.screenshot({ path: root + '/webkit.png' })
    if (result.load) {
      const s = p.locator('#search-input')
      await s.tap()
      await s.fill('图书馆')
      await s.press('Enter')
      await p.waitForFunction(() => !window.__campus.controls.transitioning)
      result.steps.push(await p.locator('#panel h2').innerText())
      await p.locator('[data-do="directions"]').tap()
      await p.waitForFunction(() => !window.__campus.controls.transitioning)
      result.steps.push(await p.locator('#nav-out .journey').innerText())
      await p.locator('[data-do="start-walk"]').tap()
      await p.waitForFunction(() => !window.__campus.controls.transitioning)
      result.steps.push(await p.evaluate(() => window.__campus.controls.mode))
      await p.screenshot({ path: root + '/webkit-walk.png' })
    }
  }
} catch (e) {
  result.errors.push(String(e).slice(0, 450))
} finally {
  if (browser) await browser.close()
  console.log(result.load, result.steps, result.errors.slice(0, 2), result.warnings.slice(0, 1))
  writeFileSync(resolve(root, 'webkit.json'), JSON.stringify(result, null, 2))
}
