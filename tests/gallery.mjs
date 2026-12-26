/** Capture public-facing screenshots using the live production build. All frames come from WebGL. */
import { openBrowser, baseURL } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const out = process.env.OUT || 'screenshots'
const { page, browser, version, gl, errors, warnings } = await openBrowser(
  process.env.ENGINE || 'edge',
  [1920, 1080],
)
mkdirSync(out, { recursive: true })
const pause = ms => page.waitForTimeout(ms)
const btn = id =>
  page
    .locator('[data-do="' + id + '"]:visible')
    .first()
    .click()
const logger = { version, gl, width: 1920, height: 1080, frames: [], errors, warnings }
const ready = async (delay = 760) => {
  await page.waitForFunction(() => window.__campus?.ready && !window.__campus.controls.transitioning)
  await pause(380)
  await page.waitForFunction(() => window.__campus?.models.pending === 0)
  await pause(delay)
}
const shot = async (id, title, delay = 550) => {
  await ready(delay)
  const details = await page.evaluate(() => {
    const a = window.__campus
    return {
      hour: a.options.hour,
      season: a.options.season,
      weather: a.options.weather,
      mode: a.controls.mode,
      eye: a.controls.camera.position.toArray().map(x => +x.toFixed(2)),
      quality: a.options.quality,
      nearModels: a.models.pairs.filter(p => p.near?.visible).length,
    }
  })
  await page.screenshot({ path: out + '/' + id + '.jpg', type: 'jpeg', quality: 95 })
  logger.frames.push({ src: id + '.jpg', title, ...details })
  console.log(id, title)
}
const go = async (id, near = false) =>
  page.evaluate(
    ([id, n]) => {
      const a = window.__campus
      a.go(a.data.byId.get(id), n)
    },
    [id, near],
  )
const close = () => page.locator('#panel [data-do="close"]').click()
const setSky = async (hour, season = '春季', weather = '晴天') => {
  await btn('weather')
  await page.locator('#hour').evaluate((e, v) => {
    e.value = String(v)
    e.dispatchEvent(new Event('input', { bubbles: true }))
  }, hour)
  await page.locator('[data-season="' + season + '"]').click()
  await page.locator('[data-weather="' + weather + '"]').click()
  await page.locator('#options [data-do="close"]').click()
}
try {
  await page.goto(baseURL + '?inspect=1')
  await ready(725)
  await shot('01-overview', '闵行校区全景')
  await page.locator('.landmark[data-go="w544282891"]').click()
  await shot('02-library', '图书馆主楼、裙楼与实拍信息卡')
  await btn('directions')
  await shot('03-route', '从南门到图书馆的步行导航')
  await btn('start-walk')
  await ready()
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await pause(2640)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await shot('04-walking', '第一人称沿杏林路步行')
  await btn('orbit')
  await ready()
  await btn('clear-route')
  await close()
  await btn('landmarks')
  await btn('fold-map')
  await btn('toggle-tags')
  await page.evaluate(() => {
    window.__campus.options.motion = false
  })
  await go('southgate', true)
  await shot('05-south', '东川路南门')
  await go('westgate', true)
  await shot('06-west', '西门内侧的光华门')
  await go('w288190693')
  await shot('07-teaching', '第一教学楼与围合庭院')
  await go('w288190692', true)
  await shot('08-lecture', '第二教学楼入口')
  await go('w288190697', true)
  await shot('09-physics', '物理楼南侧入口')
  await go('w535583343')
  await shot('10-optics', '光学大楼与科研区')
  await go('w288194910')
  await shot('11-dormitories', '河东本科生公寓')
  await go('blossom', true)
  await shot('12-waterfront', '樱花步道与亲水平台')
  await go('w288190703')
  await shot('13-activity', '大学生活动中心屋顶花园')
  await go('w293675413')
  await shot('14-xiayu', '夏雨厅与圆形花坛')
  await go('w351181088', true)
  await shot('15-bridge', '尚义桥与紫竹源')
  await go('w249854308')
  await shot('16-stadium', '东操场和体育馆')
  await go('w288190701')
  await shot('17-office', '行政办公楼与楼前环路')
  await go('r3900454')
  await shot('18-humanities', '人文楼圆厅和内院')
  await go('w1165002247')
  await shot('19-chemistry', '绿色化学材料大楼')
  await go('underpass-west', true)
  await shot('20-rail', '学林路下穿通道')
  await go('w544282891')
  await setSky(17.5, '秋季')
  await shot('21-autumn', '秋季黄昏的图书馆')
  await setSky(20.5, '夏季')
  await go('w249854308')
  await shot('22-night', '夜间运动场')
  await go('westgate')
  await shot('23-lit-gate', '夜间的光华门')
  await setSky(15.5, '春季', '小雨')
  await go('blossom', true)
  await shot('24-rain', '小雨中的滨水步道')
  await setSky(10, '冬季', '多云')
  await go('w288190683')
  await shot('25-winter', '冬季的第三教学楼')
  await setSky(11, '夏季')
  await btn('fold-map')
  await btn('toggle-tags')
  await btn('top')
  await shot('26-plan', '全校垂直俯瞰')
  await btn('fly')
  await page.evaluate(() => {
    const a = window.__campus
    const p = a.controls.camera
    p.position.set(36, 118, 339)
    p.lookAt(-143, 13, 115)
    const d = p.getWorldDirection(p.position.clone())
    const x = a.controls
    x.pitch = x.pitchTarget = Math.asin(d.y)
    x.yaw = x.yawTarget = Math.atan2(-d.x, -d.z)
  })
  await shot('27-flight', '飞行模式俯视教学区')
  await btn('orbit')
  await btn('tour')
  await btn('tour-speed')
  await btn('tour-next')
  await page.waitForFunction(() => window.__campus.controls.tour.metres > 232)
  await btn('tour-pause')
  await shot('28-guide', '实时导览与暂停控制')
  await btn('tour-close')
  await btn('home')
  await ready()
  await btn('settings')
  await page.locator('[data-pref="dark"]').click()
  await shot('29-settings', '深色界面与四档画质')
  await page.locator('#options [data-do="close"]').click()
  await btn('weather')
  await shot('30-environment', '时间、季节与天气控制')
  assert.equal(errors.length, 0)
} finally {
  writeFileSync(out + '/index.json', JSON.stringify(logger, null, 2))
  await browser.close()
}
