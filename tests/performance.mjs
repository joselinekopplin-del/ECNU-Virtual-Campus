/** 1920×1080, real rAF timestamps and compositor frames. Run one browser at a time.
 * The canvas draw buffer, time to first frame, 1% low, latency and shader errors
 * are reported separately. The performance harness never caps or synthesises frames.
 */
import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const engine = process.env.ENGINE || 'edge',
  out = process.env.OUT || 'docs/measurements'
const n = +(process.env.SAMPLE_SECONDS || 6),
  quick = process.env.QUICK === '1'
const { browser, page, errors, warnings, gl, version } = await openBrowser(engine, [1920, 1080])
mkdirSync(out, { recursive: true })
const sum = a => a.reduce((s, x) => s + x, 0)
const fmt = x => +x.toFixed(2)
const result = {
  engine,
  version,
  gl,
  headless: true,
  viewport: [1920, 1080],
  deviceScaleFactor: 1,
  sampled: new Date().toISOString(),
  secondsPerSegment: n,
  segments: [],
}
async function sample(name, seconds = n) {
  const nodeStart = performance.now()
  const data = await page.evaluate(async s => {
    const app = window.__campus,
      arr = [],
      frame = fn => requestAnimationFrame(fn)
    let t = -1,
      last,
      dt = 0,
      draw = 0,
      faces = 0,
      worst = 0,
      pending = 0
    const steps = app.stats.frames
    const g = app.renderer.getContext(),
      canvas = app.canvas
    const initial = performance.now()
    await new Promise(done => {
      frame(function loop(stamp) {
        const at = performance.now()
        if (t < 0) {
          t = at
          last = at
        } else {
          let d = at - last
          arr.push(d)
          last = at
          dt = at - t
          worst = Math.max(worst, d)
          draw += app.stats.calls
          faces += app.stats.triangles
          if (app.models.pending) pending++
        }
        if (dt >= s * 1000) {
          done()
          return
        }
        frame(loop)
      })
    })
    const samples = arr.length
    return {
      arr,
      ms: dt,
      measuredMs: performance.now() - initial,
      frames: app.stats.frames - steps,
      samples,
      maxGap: worst,
      calls: draw / samples,
      tris: faces / samples,
      loading: pending,
      res: [canvas.width, canvas.height],
      glError: g.getError(),
      heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576),
      mem: { ...app.renderer.info.memory },
      quality: app.options.quality,
    }
  }, seconds)
  const wallMs = performance.now() - nodeStart
  const ordered = data.arr.slice().sort((a, b) => a - b)
  const pct = p => ordered[Math.min(ordered.length - 1, Math.floor(p * ordered.length))]
  const slow = ordered.slice(-Math.max(1, Math.ceil(data.samples * 0.01)))
  const unit = {
    name,
    quality: data.quality,
    drawingBuffer: data.res,
    samples: data.samples,
    seconds: fmt(data.ms / 1000),
    wallSeconds: fmt(wallMs / 1000),
    fps: fmt((1000 * data.samples) / data.ms),
    wallFps: fmt((1000 * data.samples) / wallMs),
    p50Ms: fmt(pct(0.5)),
    p95Ms: fmt(pct(0.95)),
    p99Ms: fmt(pct(0.99)),
    slowest1pcFPS: fmt((1000 * slow.length) / sum(slow)),
    maxFrameTimeMs: fmt(data.maxGap),
    over33ms: data.arr.filter(x => x > 33.334).length,
    over50ms: data.arr.filter(x => x > 50).length,
    meanCalls: fmt(data.calls),
    meanTriangles: Math.round(data.tris),
    framesDuringAsyncLoad: data.loading,
    webglError: data.glError,
    jsHeapMiB: data.heap,
    geometries: data.mem.geometries,
    textures: data.mem.textures,
  }
  result.segments.push(unit)
  console.log(
    name,
    unit.fps,
    'fps, p95',
    unit.p95Ms,
    'max',
    unit.maxFrameTimeMs,
    'over33ms',
    unit.over33ms,
    'async',
    unit.framesDuringAsyncLoad,
  )
  assert.equal(data.glError, 0)
}
const pause = ms => page.waitForTimeout(ms)
async function move(key, near = false) {
  await page.evaluate(
    ([id, close]) => {
      const a = window.__campus
      if (id === 'home') a.controls.overview()
      else a.go(a.data.byId.get(id), close)
    },
    [key, near],
  )
}
const wait = async (wait = 1150) => {
  await page.waitForFunction(() => !window.__campus.controls.transitioning)
  await pause(wait)
  await page.waitForFunction(() => window.__campus.models.pending === 0)
}
const set = async (quality, weather = '晴天', hour = 15.5) => {
  await page.evaluate(
    ([quality, weather, hour]) => {
      const a = window.__campus
      a.options.quality = quality
      a.options.weather = weather
      a.options.hour = hour
      a.persist()
    },
    [quality, weather, hour],
  )
  await wait()
}
try {
  const t = performance.now()
  await page.goto(baseURL + '?inspect=1', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__campus?.ready)
  result.firstReadySeconds = fmt((performance.now() - t) / 1000)
  await wait(450)
  result.bootSeconds = fmt((performance.now() - t) / 1000)
  await sample('overview-high')
  const jump = async (id, target) => {
    await move(id)
    await sample(target, 3.5)
    await wait(350)
  }
  await jump('w544282891', 'first-approach')
  await sample('library-high')
  await jump('blossom', 'river-approach')
  await sample('river-high')
  await set(2, '小雨', 17.2)
  await page.evaluate(() => {
    const a = window.__campus
    a.controls.beginTour(['southgate', 'w544282891', 'westgate', 'w288190697'])
  })
  await wait(540)
  await sample('rain-tour-high')
  await page.evaluate(() => {
    const a = window.__campus
    a.controls.takeover()
    a.controls.switchMode('walk', a.data.byId.get('southgate').access, [-58, 516])
  })
  await wait(600)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await sample('rain-walk-high')
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  if (!quick) {
    await set(2, '晴天', 20.5)
    await move('w249854308')
    await wait()
    await sample('stadium-night-high')
    await set(2)
    await move('home')
    await wait()
    await page.keyboard.down('ArrowRight')
    await sample('rotating-high')
    await page.keyboard.up('ArrowRight')
    await pause(430)
  }
  await set(1)
  await move('home')
  await wait()
  await sample('overview-medium')
  await move('blossom')
  await wait()
  await sample('river-medium')
  if (!quick) {
    await set(0)
    await sample('river-low', 4)
    await set(3)
    await sample('river-ultra', 5)
    await set(2)
    await move('home')
    await wait(1600)
  }
  result.downloads = await page.evaluate(() => {
    const entries = performance.getEntriesByType('resource')
    return {
      count: entries.length,
      bytes: entries.reduce((s, f) => s + f.encodedBodySize, 0),
      nonlocal: entries
        .filter(
          e => new URL(e.name).protocol.startsWith('http') && new URL(e.name).origin !== location.origin,
        )
        .map(e => e.name),
    }
  })
  result.errors = errors
  result.warnings = warnings
  result.ok = errors.length === 0 && result.downloads.nonlocal.length === 0
} finally {
  writeFileSync(out + '/' + engine + '-performance.json', JSON.stringify(result, null, 2))
  await browser.close()
}
