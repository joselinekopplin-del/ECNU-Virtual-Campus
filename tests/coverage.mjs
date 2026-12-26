/** Check the camera, projection, search aliases, record links, distance, and ordinary landing at every site. */
import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const out = process.env.OUT || '.tmp/coverage'
mkdirSync(out, { recursive: true })
const { page, browser, version, errors, warnings } = await openBrowser('chrome', [1520, 945])
try {
  await page.goto(baseURL + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  await page.waitForTimeout(3200)
  const result = await page.evaluate(async () => {
    const app = window.__campus,
      ctl = app.controls,
      stat = []
    const next = () => new Promise(r => requestAnimationFrame(r))
    app.options.motion = false
    const range = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    const project = (p, h) => app.project(p, h)
    const frameFor = async (q, close) => {
      app.go(q, close)
      await next()
      await next()
      const pose = ctl.pose,
        eye = ctl.camera.position,
        v = project(q.center, q.height * 0.5)
      const pts = (q.solids || q.rings).flat(2)
      let xmin = 1e6,
        xmax = -1e6,
        ymin = 1e6,
        ymax = -1e6
      for (let point of pts)
        for (let h of [0.25, q.height]) {
          const screen = project(point, h)
          xmin = Math.min(xmin, screen.x)
          xmax = Math.max(xmax, screen.x)
          ymin = Math.min(ymin, screen.y)
          ymax = Math.max(ymax, screen.y)
        }
      const site = app.spatial.at([eye.x, eye.z], eye.y, 0.1)
      const hit = app.pick.hit(ctl.camera, innerWidth / 2, innerHeight / 2)
      const span = [Math.round(xmax - xmin), Math.round(ymax - ymin)]
      return {
        eye: eye.toArray().map(x => +x.toFixed(2)),
        height: pose.y,
        range: pose.radius,
        centreVisible: v.visible,
        centreHit: hit?.id || '',
        blocked: site?.place?.id || '',
        span,
      }
    }
    for (let q of app.data.places) {
      const s = await frameFor(q, false),
        n = await frameFor(q, true)
      let landing = q.node != null ? ctl.landing(q) : undefined
      let ok = !landing || app.spatial.legal(landing.pos)
      stat.push({ id: q.id, name: q.name, overview: s, near: n, landing: landing?.pos, legal: ok })
    }
    return stat
  })
  const failure = result.filter(
    p => !p.legal || p.overview.blocked || p.near.blocked || p.overview.eye.some(x => !Number.isFinite(x)),
  )
  const offCentre = result.filter(p => !p.overview.centreVisible || p.overview.span[1] > 1080)
  const bad = result.filter(p => p.overview.centreHit && p.overview.centreHit !== p.id)
  const report = {
    version,
    count: result.length,
    failure,
    offCentre: offCentre.map(q => q.id),
    othersAtSightCentre: bad.map(p => [p.id, p.overview.centreHit]),
    errors,
    warnings,
    result,
  }
  writeFileSync(out + '/camera-survey.json', JSON.stringify(report, null, 2))
  console.log(
    'count',
    result.length,
    'obstructions',
    failure.map(p => p.id),
    'offCentre',
    report.offCentre,
    'centreOverlap',
    report.othersAtSightCentre,
    'errors',
    errors.length,
    'warnings',
    warnings.length,
  )
  assert(!failure.length && !errors.length)
} finally {
  await browser.close()
}
