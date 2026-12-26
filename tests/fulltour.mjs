import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const engine = process.env.ENGINE || 'edge'
const out = process.env.OUT || 'docs/measurements'
mkdirSync(out, { recursive: true })
const { page, browser, errors, warnings, version, gl } = await openBrowser(engine)
const report = { engine, version, gl, errors, warnings, completed: false }
try {
  await page.goto(baseURL + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  await page.waitForTimeout(2700)
  await page.click('.mode[data-do="tour"]')
  await page.click('[data-do="tour-speed"]')
  const list = await page.evaluate(() => {
    const a = window.__campus
    return a.controls.tour.routes.map(r => ({
      from: a.data.byId.get(r.start).name,
      to: a.data.byId.get(r.end).name,
      length: +r.length.toFixed(1),
    }))
  })
  const time = Date.now()
  console.log('Tour started', list.length, 'legs,', list.reduce((x, t) => x + t.length, 0).toFixed(1), 'm')
  const audit = await page.evaluate(async () => {
    const a = window.__campus,
      s = a.controls
    const seen = new Set(),
      places = [],
      zones = new Set()
    const sampleStats = {
      samples: 0,
      minEyeY: Infinity,
      maxEyeY: 0,
      blocked: 0,
      invalid: 0,
      missingTrail: 0,
      routes: [],
      firstCollision: null,
      eyes: [],
    }
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Tour did not finish')), 450000)
      function inspect() {
        if (!s.tour) {
          clearTimeout(timer)
          resolve()
          return
        }
        const p = s.target,
          t = s.tour
        const eye = s.camera.position
        const route = t.routes[t.index]
        const st = sampleStats
        if (!seen.has(t.index)) {
          seen.add(t.index)
          st.routes.push(t.index)
          st.eyes.push({ leg: t.index, p: [eye.x, eye.y, eye.z].map(x => +x.toFixed(1)) })
        }
        if (!a.trail.route || a.trail.route.start !== route.start) st.missingTrail++
        if (!Number.isFinite(eye.x + eye.y + eye.z + s.camera.quaternion.w)) st.invalid++
        const obj = a.spatial.at(p, eye.y, 0.09)
        if (obj?.place) {
          st.blocked++
          if (!st.firstCollision) st.firstCollision = [p, obj.place.id]
        }
        st.minEyeY = Math.min(st.minEyeY, eye.y)
        st.maxEyeY = Math.max(st.maxEyeY, eye.y)
        st.samples++
        requestAnimationFrame(inspect)
      }
      requestAnimationFrame(inspect)
    })
    return sampleStats
  })
  report.route = list
  report.audit = audit
  report.seconds = (Date.now() - time) / 1000
  report.completed =
    audit.routes.length === list.length && audit.blocked === 0 && audit.invalid === 0 && errors.length === 0
  console.log(
    'Completed:',
    report.completed,
    report.seconds,
    audit.samples,
    'samples, invalid',
    audit.invalid,
    'blocked',
    audit.blocked,
    'missing',
    audit.missingTrail,
  )
  assert(report.completed)
} finally {
  writeFileSync(out + '/tour-' + engine + '.json', JSON.stringify(report, null, 2))
  await browser.close()
}
