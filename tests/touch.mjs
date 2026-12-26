import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const sizes = [
  [390, 844],
  [1024, 768],
  [768, 1024],
  [844, 390],
]
const output = process.env.OUT || '.tmp/touch'
mkdirSync(output, { recursive: true })
for (const [width, height] of sizes) {
  const { browser, ctx, page, errors, warnings } = await openBrowser('chrome', [width, height], true)
  const name = width + 'x' + height
  const shot = async id => {
    await page.waitForTimeout(280)
    await page.screenshot({ path: output + '/' + name + '-' + id + '.jpg', quality: 92 })
  }
  const tap = async id => page.locator(id).first().tap({ timeout: 4000 })
  const gesture = async points => {
    const cdp = await ctx.newCDPSession(page)
    for (let i = 0; i < points.length; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: points[i].map(([x, y], idx) => ({ x, y, id: idx + 1, radiusX: 2, radiusY: 2 })),
      })
      await page.waitForTimeout(55)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
  }
  const settled = async () => {
    await page.waitForFunction(() => !window.__campus?.controls.transitioning)
    await page.waitForTimeout(220)
  }
  try {
    await page.goto(baseURL + '?inspect=1')
    await page.waitForFunction(() => window.__campus?.ready)
    await settled()
    await shot('home')
    await tap('#search-input')
    await page.locator('#search-input').fill('精谱')
    await page.waitForSelector('#search-pop .result')
    await tap('#search-pop .result')
    await settled()
    assert.equal(await page.locator('#panel h2').innerText(), '光学大楼')
    await shot('details')
    await tap('#panel [data-do="close"]')
    await tap('.brand')
    await settled()
    const mid = width * 0.54,
      y = height * 0.54
    const before = await page.evaluate(() => window.__campus.controls.pose.radius)
    await gesture([
      [
        [mid - 38, y],
        [mid + 38, y],
      ],
      [
        [mid - 53, y],
        [mid + 57, y],
      ],
      [
        [mid - 69, y],
        [mid + 77, y],
      ],
      [
        [mid - 83, y],
        [mid + 86, y],
      ],
    ])
    await page.waitForTimeout(400)
    const after = await page.evaluate(() => window.__campus.controls.pose.radius)
    assert(after < before * 0.87, 'pinch ' + before + ' / ' + after)
    await tap('[data-do="walk"]')
    await settled()
    const start = await page.evaluate(() => window.__campus.controls.target)
    const joy = await page.locator('#stick').boundingBox()
    assert(joy)
    const xj = joy.x + joy.width / 2,
      yj = joy.y + joy.height / 2
    await gesture([[[xj, yj]], ...Array.from({ length: 9 }, (_, k) => [[xj + 2 * k, yj - 38]])])
    await page.waitForTimeout(250)
    const end = await page.evaluate(() => window.__campus.controls.target)
    assert(Math.hypot(end[0] - start[0], end[1] - start[1]) > 0.2, 'joystick did not move')
    await tap('[data-do="fly"]')
    await settled()
    await shot('fly')
    await tap('[data-do="orbit"]')
    await tap('#weather-open')
    await tap('[data-season="秋季"]')
    await tap('[data-weather="雾天"]')
    await shot('weather')
    await tap('#options [data-do="close"]')
    await tap('[data-do="nav"]')
    await tap('[data-do="calculate"]')
    await settled()
    await shot('nav')
    console.log(name, 'pass', errors.length, 'errors', warnings.length, 'warnings')
  } catch (e) {
    await shot('failed')
    console.log(name, 'FAIL', String(e).slice(0, 280))
    process.exitCode = 1
  } finally {
    writeFileSync(output + '/' + name + '-log.json', JSON.stringify({ warnings, errors }))
    await browser.close()
  }
}
