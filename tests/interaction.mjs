/** Exercise actual browser events on the compiled application. Diagnostic reads do not drive controls. */
import { openBrowser, baseURL } from './browser.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const browserName = process.env.ENGINE || 'edge'
const out = process.env.OUT || '.tmp/interaction-' + browserName
mkdirSync(out, { recursive: true })
const { page, browser, errors, warnings, gl, version } = await openBrowser(browserName, [1920, 1080])
const steps = []
const pause = ms => page.waitForTimeout(ms)
const read = async () =>
  page.evaluate(() => {
    const app = window.__campus,
      ctl = app.controls
    return {
      mode: ctl.mode,
      pose: { ...ctl.pose },
      p: ctl.camera.position.toArray(),
      bearing: ctl.compass,
      locked: ctl.locked,
      target: ctl.target,
      route: app.trail.route?.length || 0,
      tour: ctl.tour && {
        idx: ctl.tour.index,
        d: ctl.tour.metres,
        paused: ctl.tour.paused,
        pace: ctl.tour.pace,
      },
      opt: { ...app.options },
      stats: { ...app.stats },
      select: document.querySelector('#panel h2')?.textContent || '',
      dark: document.documentElement.classList.contains('dark'),
      speed: ctl.speed,
      map: document.querySelector('#minimap').className,
      full: !!document.fullscreenElement,
    }
  })
const click = async selector => page.locator(selector).first().click({ timeout: 5500 })
const act = async id => click('[data-do="' + id + '"]')
const finish = async () => {
  await page.waitForFunction(
    () => window.__campus.ready && !window.__campus.controls.transitioning,
    {},
    { timeout: 14000 },
  )
  await pause(260)
}
const check = (test, name) => {
  assert(test, name)
  steps.push(name)
  console.log('pass', name)
}
const hold = async (key, t = 390) => {
  await page.keyboard.down(key)
  await pause(t)
  await page.keyboard.up(key)
  await pause(235)
}
const drag = async (x, y, u, v, button = 'left') => {
  await page.mouse.move(x, y)
  await page.mouse.down({ button })
  await page.mouse.move(u, v, { steps: 12 })
  await page.mouse.up({ button })
  await pause(475)
}
const search = async q => {
  await page.keyboard.press('/')
  await page.locator('#search-input').fill(q)
  await page.keyboard.press('Enter')
  await finish()
}
const shot = async n => page.screenshot({ path: out + '/' + n + '.jpg', quality: 92 })
const report = { engine: browserName, version, gl, steps, ok: false }
try {
  await page.goto(baseURL + '?inspect=1')
  await page.waitForFunction(() => window.__campus?.ready)
  await finish()
  await pause(400)
  let a = await read()
  check(a.stats.triangles > 200000 && a.mode === 'orbit', 'WebGL scene and orbit')
  await drag(1090, 637, 1240, 715)
  let b = await read()
  check(Math.abs(a.pose.bearing - b.pose.bearing) > 0.3, 'rotate by dragging')
  await drag(1140, 714, 984, 796, 'right')
  a = await read()
  check(Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z) > 12, 'right-drag pan')
  await page.mouse.wheel(0, -360)
  await pause(410)
  check((await read()).pose.radius < a.pose.radius - 10, 'wheel zoom')
  await act('zoom-in')
  await pause(430)
  b = await read()
  await act('zoom-out')
  await pause(430)
  a = await read()
  check(a.pose.radius > b.pose.radius, 'zoom controls')
  await act('north')
  await pause(775)
  check(Math.abs((await read()).bearing) < 0.004, 'compass aligns north')
  await act('top')
  await finish()
  check((await read()).pose.tilt > 1.5, 'top-down view')
  await click('#rail [data-do="home"]')
  await finish()
  a = await read()
  await act('toggle-tags')
  await pause(390)
  check(!(await page.locator('.pin:visible').count()), 'hide labels')
  // Find an exposed on-screen point on a real volume. The DOM mouse handles hover and selection.
  let pt = await page.evaluate(() => {
    let a = window.__campus
    for (let y = 340; y < 802; y += 7)
      for (let x = 695; x < 1310; x += 7) {
        if (a.pick.hit(a.controls.camera, x, y)?.id === 'w544282891') return [x, y + 5]
      }
  })
  assert(pt)
  await page.mouse.move(...pt)
  await pause(250)
  check(
    (await page.locator('#peek').innerText({ timeout: 2500 })).includes('图书馆'),
    'building hover and picking',
  )
  await page.mouse.dblclick(...pt, { delay: 60 })
  await finish()
  b = await read()
  check(b.select === '图书馆' && b.pose.radius < 112, 'double click focuses building')
  await act('next-photo')
  let photo = await page.locator('#images img').getAttribute('src')
  await act('prev-photo')
  check((await page.locator('#images img').getAttribute('src')) !== photo, 'licensed image gallery')
  await act('view-photo')
  check(await page.locator('#photo-view').isVisible(), 'view larger photograph')
  await page.keyboard.press('ArrowRight')
  await act('close-photo')
  await click('#panel [data-do="close"]')
  await act('toggle-tags')
  await click('.brand')
  await finish()
  await act('landmarks')
  check((await page.locator('#quick.folded').count()) === 1, 'fold landmarks')
  await act('landmarks')
  await act('catalogue')
  for (const cat of [
    '全部',
    '教学',
    '科研',
    '文化',
    '行政',
    '校门',
    '体育',
    '餐饮',
    '住宿',
    '服务',
    '景观',
    '桥梁',
    '地标',
  ]) {
    await click('[data-cat="' + cat + '"]')
    assert((await page.locator('.result-list .result').count()) > 0, cat)
  }
  check(true, '13 catalogue tabs')
  await click('#panel [data-do="close"]')
  await search('精谱')
  check((await read()).select === '光学大楼', 'search institute alias')
  await act('near')
  await finish()
  check((await read()).pose.radius < 120, 'near view')
  await click('#panel [data-do="close"]')
  await search('一教')
  check((await read()).select === '第一教学楼', 'numbered building aliases')
  await act('arrive')
  await finish()
  a = await read()
  check(a.mode === 'walk' && a.p[1] < 3.7, 'enter at reachable position')
  await page.mouse.click(960, 540)
  await pause(250)
  let locked = (await read()).locked
  report.pointerLock = locked
  if (locked) {
    await page.mouse.move(1110, 587)
    await pause(150)
    await page.keyboard.press('Escape')
    await pause(180)
  } else await drag(940, 522, 1110, 580)
  b = await read()
  check(Math.abs(b.bearing - a.bearing) > 0.012, 'look with mouse')
  if (locked) check(!b.locked, 'Esc releases pointer')
  await hold('s')
  let c = await read()
  check(Math.hypot(b.p[0] - c.p[0], b.p[2] - c.p[2]) > 0.15, 'walk backward')
  await page.keyboard.down('Shift')
  await hold('a')
  await page.keyboard.up('Shift')
  a = await read()
  check(Math.hypot(a.p[0] - c.p[0], a.p[2] - c.p[2]) > 0.4, 'Shift and strafe')
  await act('fly')
  await finish()
  a = await read()
  await hold('e')
  b = await read()
  check(b.mode === 'fly' && b.p[1] > a.p[1] + 2, 'fly up')
  await hold('q')
  check((await read()).p[1] < b.p[1] - 2, 'fly down')
  await page.mouse.move(971, 522)
  await page.mouse.wheel(0, -202)
  await pause(330)
  check((await read()).speed > a.speed, 'flight speed')
  await hold('w')
  await hold('d')
  await act('orbit')
  await finish()
  await act('home')
  await finish()
  await act('fold-map')
  check((await read()).map.includes('fold'), 'fold map')
  await click('#map-return')
  await act('enlarge-map')
  await pause(310)
  check((await read()).map.includes('large'), 'expand map')
  a = await read()
  const rect = await page.locator('#mini-map').boundingBox()
  await page.mouse.click(rect.x + rect.width * 0.356, rect.y + rect.height * 0.328)
  await finish()
  b = await read()
  check(Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z) > 50, 'click map jumps')
  await act('nav')
  await page.locator('#from').fill('光华门')
  await page.locator('#from').press('Enter')
  await page.locator('#to').fill('物理楼')
  await page.locator('#to').press('Enter')
  await act('calculate')
  await finish()
  b = await read()
  check(b.route > 100 && b.route < 1600, 'A* directions from west gate to physics')
  await act('swap')
  await finish()
  check(Math.abs((await read()).route - b.route) < 0.01, 'swap endpoints')
  await act('route-view')
  await finish()
  await act('clear-route')
  check((await read()).route === 0, 'clear route')
  await act('here')
  await act('calculate')
  await finish()
  check((await read()).route > 1, 'nearest graph point routing')
  await act('start-walk')
  await finish()
  a = await read()
  check(a.mode === 'walk' && a.route > 0, 'walk with trail')
  await act('orbit')
  await finish()
  await act('clear-route')
  await click('#panel [data-do="close"]')
  await act('tour')
  await pause(810)
  a = await read()
  check(a.tour?.d > 4, 'automatic guided route')
  await act('tour-pause')
  a = await read()
  await pause(440)
  check(a.tour.d === (await read()).tour.d, 'pause guided route')
  await act('tour-speed')
  await act('tour-next')
  check((await read()).tour.idx === 1 && (await read()).tour.pace === 2, 'next stop and tour speed')
  await act('tour-prev')
  await act('tour-pause')
  await pause(410)
  check((await read()).tour.d > 2, 'previous and resume')
  await drag(977, 526, 1100, 570)
  check(!(await read()).tour, 'manual camera takeover')
  await act('tour')
  await act('tour-close')
  check(!(await read()).tour, 'exit tour button')
  await click('.brand')
  await finish()
  await act('weather')
  for (const hour of [6, 9, 12, 15.5, 18.42, 21]) {
    await click('[data-hour="' + hour + '"]')
    await pause(100)
    assert(Math.abs((await read()).opt.hour - hour) < 0.02)
  }
  check(true, 'six time presets')
  const time = page.locator('#hour')
  await time.press('End')
  check((await read()).opt.hour === 24, '24-hour time range')
  await time.press('Home')
  check((await read()).opt.hour === 0, 'midnight value')
  await click('[data-hour="12"]')
  for (const x of ['春季', '夏季', '秋季', '冬季']) {
    await click('[data-season="' + x + '"]')
    await pause(100)
    assert((await read()).opt.season === x)
  }
  for (const x of ['多云', '阴天', '小雨', '雾天', '晴天']) {
    await click('[data-weather="' + x + '"]')
    await pause(150)
    assert((await read()).opt.weather === x)
  }
  check(true, 'seasons and five weather modes')
  await act('reset-weather')
  check((await read()).opt.hour === 15.5, 'restore daylight')
  await act('settings')
  for (const key of ['trees', 'life', 'labels', 'dark', 'shadows', 'motion', 'showStats', 'map']) {
    let value = (await read()).opt[key]
    await click('[data-pref="' + key + '"]')
    await pause(130)
    assert((await read()).opt[key] !== value, key)
    await click('[data-pref="' + key + '"]')
  }
  check(true, 'preference switches')
  for (const i of [0, 1, 3, 2]) {
    await click('[data-quality="' + i + '"]')
    await pause(240)
    assert.equal((await read()).opt.quality, i)
  }
  check(true, 'four quality presets')
  await page.locator('#movement-speed').press('ArrowRight')
  check((await read()).opt.speed > 1, 'movement speed setting')
  await click('#options [data-do="help"]')
  check(await page.locator('#options .help').count(), 'help and attribution')
  await click('#options [data-do="close"]')
  await act('fullscreen')
  await pause(310)
  check((await read()).full, 'fullscreen enter')
  await act('fullscreen')
  await pause(310)
  check(!(await read()).full, 'fullscreen exit')
  await click('#credits [data-do="help"]')
  await page.keyboard.press('Escape')
  await click('#search-input')
  await page.locator('#search-input').fill('zzzz')
  check(await page.locator('.empty').isVisible(), 'empty search state')
  await act('clear-search')
  await click('.brand')
  await finish()
  check(!errors.length, 'no console or network errors')
  report.ok = true
} catch (e) {
  report.reason = String(e)
  console.log('FAIL', String(e).slice(0, 500))
  await shot('failure')
  process.exitCode = 1
} finally {
  report.consoleErrors = errors
  report.warnings = warnings
  report.last = await read().catch(() => null)
  writeFileSync(out + '/interactions.json', JSON.stringify(report, null, 2))
  await browser.close()
}
