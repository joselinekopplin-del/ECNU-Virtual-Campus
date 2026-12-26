import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const { page, browser, errors, warnings, gl } = await openBrowser(
  process.env.ENGINE || 'edge',
  [+(process.env.WIDTH || 1540), +(process.env.HEIGHT || 954)],
  process.env.TOUCH === 'yes',
)
const out = process.env.OUT || '.tmp/preview'
mkdirSync(out, { recursive: true })
const shot = async name => {
  await page.waitForTimeout(380)
  await page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  console.log(name, await page.evaluate(() => window.__campus?.controls.mode))
}
try {
  await page.goto(baseURL + '?inspect=1', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__campus?.ready)
  await page.waitForTimeout(2950)
  await shot('overview')
  if (process.env.TOUCH === 'yes') await page.locator('.land-title').click()
  await page.locator('.landmark[data-go="w544282891"]').click()
  await page.waitForTimeout(2070)
  await shot('library')
  await page.locator('[data-do="directions"]').click()
  await page.waitForTimeout(1410)
  await shot('navigation')
  await page.locator('[data-do="start-walk"]').click()
  await page.waitForTimeout(1350)
  await page.keyboard.down('w')
  await page.waitForTimeout(1100)
  await page.keyboard.up('w')
  await shot('start')
  await page.locator('.mode[data-do="fly"]').click()
  await page.keyboard.down('e')
  await page.waitForTimeout(1250)
  await page.keyboard.up('e')
  await shot('fly')
  await page.locator('.mode[data-do="tour"]').click()
  await page.waitForTimeout(1200)
  await shot('tour')
  await page.locator('[data-do="tour-pause"]').click()
  await page.locator('[data-do="tour-close"]').click()
  await page.locator('.brand').click()
  await page.waitForTimeout(1720)
  await page.locator('#weather-open').click()
  await page.locator('[data-hour="21"]').click()
  await shot('night')
  console.log('status', errors.length, 'errors', warnings.length, 'warnings', warnings.slice(0, 1))
} finally {
  writeFileSync(out + '/log.json', JSON.stringify({ gl, errors, warnings }, null, 2))
  await browser.close()
}
