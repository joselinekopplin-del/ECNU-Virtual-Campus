import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = process.env.OUT || '.tmp/underpasses'
mkdirSync(out, { recursive: true })
const { page, browser, gl, errors, warnings } = await openBrowser(process.env.ENGINE || 'edge', [1500, 950])
const report = { gl, errors, warnings, tracks: [] }
try {
  await page.goto(baseURL + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  for (let [name, from, to] of [
    ['west', [-405.75, -395.24], [-401.06, -360.77]],
    ['east', [-54.23, -447.75], [-51.075, -411.79]],
  ]) {
    const v = await page.evaluate(
      ([from, to]) => {
        const a = window.__campus
        a.options.motion = false
        const ra = a.router.route(a.router.nearest(from), a.router.nearest(to))
        a.controls.switchMode('walk', from, to)
        a.trail.set(ra)
        return ra.length
      },
      [from, to],
    )
    await page.waitForTimeout(1200)
    await page.screenshot({ path: out + '/' + name + '-entry.jpg', quality: 93 })
    const start = await page.evaluate(() => window.__campus.controls.target)
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    let min = 3,
      mid = false,
      points = [],
      max = 0
    const mark = Date.now()
    while (Date.now() - mark < 10200) {
      const pos = await page.evaluate(() => window.__campus.controls.camera.position.toArray())
      points.push(pos)
      min = Math.min(min, pos[1])
      if (pos[1] < -0.38 && !mid) {
        mid = true
        await page.screenshot({ path: out + '/' + name + '-bottom.jpg', quality: 92 })
      }
      max = Math.hypot(pos[0] - start[0], pos[2] - start[1])
      if (max > v + 1.5) break
      await page.waitForTimeout(90)
    }
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    await page.waitForTimeout(280)
    await page.screenshot({ path: out + '/' + name + '-exit.jpg', quality: 92 })
    report.tracks.push({
      name,
      span: v,
      minimumEyeY: min,
      advance: max,
      points: points.map(r => r.map(v => +v.toFixed(2))),
    })
    console.log(name, 'span', v, 'minY', min, 'total', max)
    assert(min < -0.35 && max > v - 1)
  }
  assert(!errors.length)
} finally {
  writeFileSync(out + '/measurements.json', JSON.stringify(report, null, 2))
  await browser.close()
}
