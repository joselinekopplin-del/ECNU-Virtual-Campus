import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
export const browsers = {
  edge: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  chrome: [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    resolve('.tmp/chrome-win64/chrome.exe'),
  ].find(x => x && existsSync(x)),
}
export const openBrowser = async (name = 'edge', size = [1920, 1080], mobile = false) => {
  const executablePath = browsers[name]
  if (!executablePath && name !== 'chromium')
    throw Error('No installed browser for ' + name + '. Set CHROME_PATH for Chrome for Testing.')
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: [
      '--enable-gpu',
      '--use-angle=d3d11',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--no-first-run',
      '--disable-extensions',
      '--disable-features=Translate',
    ],
  })
  const ctx = await browser.newContext({
    viewport: { width: size[0], height: size[1] },
    deviceScaleFactor: 1,
    hasTouch: mobile,
    isMobile: mobile,
    locale: 'zh-CN',
    colorScheme: 'light',
  })
  const page = await ctx.newPage()
  const errors = [],
    warnings = []
  page.on('pageerror', e => {
    errors.push(e.stack || e.message)
    console.log('PAGE ERROR', e.message.slice(0, 550))
  })
  page.on('console', m => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log('CONSOLE ERROR', m.text().slice(0, 1300))
    } else if (m.type() === 'warning') warnings.push(m.text())
  })
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  const gl = await page.evaluate(() => {
    const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' })
    if (!g) return null
    const r = g.getExtension('WEBGL_debug_renderer_info')
    const gpu = {
      renderer: r ? g.getParameter(r.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER),
      vendor: r ? g.getParameter(r.UNMASKED_VENDOR_WEBGL) : g.getParameter(g.VENDOR),
      maxTexture: g.getParameter(g.MAX_TEXTURE_SIZE),
      webgl: g.getParameter(g.VERSION),
    }
    g.getExtension('WEBGL_lose_context')?.loseContext()
    return gpu
  })
  return { browser, ctx, page, gl, version: browser.version(), errors, warnings }
}
export const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5183/'
