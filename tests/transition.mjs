import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const name = process.env.ENGINE || 'edge'
const out = process.env.OUT || '.tmp/trace'
const { browser, page, errors, warnings } = await openBrowser(name)
mkdirSync(out, { recursive: true })
try {
  await page.goto(baseURL + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  await page.waitForTimeout(2950)
  const trace = await page.evaluate(async () => {
    const app = window.__campus,
      renderer = app.renderer,
      events = []
    const gl = renderer.getContext()
    let start = performance.now(),
      last = performance.now(),
      depth = 0
    const emit = (tag, len, time = performance.now(), detail = '') => {
      events.push([
        Math.round(time - start),
        tag,
        +len.toFixed(2),
        Math.round(app.controls.camera.position.y),
        app.stats.frames,
        app.models.pending,
        renderer.info.programs.length,
        detail,
      ])
    }
    const wrap = (obj, fn, key = fn, minimum = 3) => {
      if (!obj[fn]) return
      const orig = obj[fn].bind(obj)
      obj[fn] = (...args) => {
        const a = performance.now()
        let label = key
        if (fn === 'render') label = args[1] === app.controls.camera ? 'main' : 'aux render'
        const v = orig(...args),
          ms = performance.now() - a
        if (ms >= minimum) emit(label, ms, a)
        return v
      }
    }
    for (let key of [
      'getProgramParameter',
      'getShaderParameter',
      'texImage2D',
      'generateMipmap',
      'bufferData',
      'compileShader',
      'linkProgram',
      'drawElements',
      'drawElementsInstanced',
      'bindFramebuffer',
      'getUniformLocation',
    ]) {
      wrap(gl, key, key, 2)
    }
    for (let [tag, obj] of Object.entries({
      model: app.models,
      sky: app.sky,
      trees: app.trees,
      camera: app.controls,
      trail: app.trail,
    }))
      wrap(obj, 'update', tag)
    wrap(renderer, 'render')
    for (let pair of app.models.pairs) {
      const f = pair.load
      pair.load = async function () {
        let t = performance.now()
        const v = f.call(this)
        let ms = performance.now() - t
        emit('request ' + pair.name, ms, t)
        const o = await v
        emit('ready ' + pair.name, performance.now() - t, t)
        return o
      }
    }
    new PerformanceObserver(list =>
      list.getEntries().forEach(e => emit('task', e.duration, e.startTime)),
    ).observe({ type: 'longtask', buffered: false })
    let running = true
    requestAnimationFrame(function loop() {
      const now = performance.now()
      if (now - last > 15) emit('frame', now - last, last)
      last = now
      if (running) requestAnimationFrame(loop)
    })
    for (let id of ['w544282891', 'blossom', 'westgate', 'w288190697', 'w249854308', 'w544282891']) {
      emit('target ' + id, 0)
      app.go(app.data.byId.get(id))
      await new Promise(done => setTimeout(done, 3100))
    }
    running = false
    return events.sort((a, b) => a[0] - b[0])
  })
  writeFileSync(
    out + '/' + name + '-transitions.json',
    JSON.stringify({ trace, warnings, errors }, null, 2),
  )
  console.log(
    JSON.stringify(
      trace
        .filter(x => x[2] > 30 && !x[1].startsWith('ready'))
        .sort((a, b) => b[2] - a[2])
        .slice(0, 18),
    ),
  )
} finally {
  await browser.close()
}
