import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const { page, browser, errors, warnings } = await openBrowser(process.env.ENGINE || 'edge', [
  +(process.env.WIDTH || 1536),
  +(process.env.HEIGHT || 960),
])
const out = process.env.OUT || '.tmp/views'
mkdirSync(out, { recursive: true })
const configs = JSON.parse(process.env.VIEWS || '[]')
try {
  await page.goto(baseURL + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  await page.evaluate(() => {
    const a = window.__campus
    a.options.motion = false
  })
  for (const cfg of configs) {
    await page.evaluate(cfg => {
      const app = window.__campus
      const [name, x, z, dist, bearing, pitch, time, focusY, season] = cfg
      app.options.hour = time
      if (season) app.options.season = season
      if (typeof x === 'string') {
        const spot = app.data.byId.get(x)
        if (z === 'walk') app.controls.switchMode('walk', spot.access, spot.center)
        else app.go(spot, !!z)
      } else app.controls.glide({ x, y: focusY || 0, z, radius: dist, bearing, tilt: pitch }, 0)
      if (document.querySelector('#weather-open strong'))
        document.querySelector('#weather-open strong').textContent =
          String(Math.floor(time)).padStart(2, '0') +
          ':' +
          String(Math.round((time % 1) * 60)).padStart(2, '0')
    }, cfg)
    await page.waitForTimeout(860)
    await page.waitForFunction(() => window.__campus.models.pending === 0)
    await page.screenshot({ path: out + '/' + cfg[0] + '.jpg', quality: 94 })
    console.log(
      cfg[0],
      await page.evaluate(() => [
        window.__campus.stats.fps,
        ...window.__campus.controls.camera.position.toArray().map(Math.round),
      ]),
    )
  }
} finally {
  writeFileSync(out + '/log.json', JSON.stringify({ errors, warnings }, null, 2))
  await browser.close()
}
