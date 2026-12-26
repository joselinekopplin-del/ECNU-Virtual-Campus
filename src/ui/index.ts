import type { CampusApp } from '../engine'
import { DEFAULTS, findPlaces, formatM, formatTime, distance, mobile } from '../data'
import type { Place, Season, Weather, Quality, Point } from '../data'
import { button as ib, icon, text } from './icons'
import {
  layout,
  weatherPart,
  weatherPanel,
  settingsPanel,
  helpPanel,
  sectionHead,
  results,
  tourIds,
  MAIN,
} from './layout'
import { Minimap } from './minimap'
import { details, figure, media } from './details'
import { Navigation } from './navigation'
import { closestOnRoute } from '../route'
import './ui.css'
type Drawer = 'place' | 'catalogue' | 'nav' | ''
type Popup = 'weather' | 'settings' | 'help' | ''
export function mount(app: CampusApp) {
  const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
  const root = $('interface'),
    ctl = app.controls,
    data = app.data,
    s = app.options
  root.innerHTML = layout(s)
  const quick = $('quick'),
    panel = $('panel'),
    tools = $('options'),
    input = $<HTMLInputElement>('search-input'),
    pop = $('search-pop'),
    peek = $('peek'),
    hint = $('instruction'),
    tour = $('tour-card'),
    dialog = $<HTMLDialogElement>('photo-view')
  let tab: Drawer = '',
    popup: Popup = '',
    active: Place | undefined,
    photoIndex = 0,
    folded = mobile,
    category = '地标',
    openLarge = false,
    hovered: Place | undefined
  let hoverX = -1,
    hoverY = -1,
    refreshHover = false,
    lastHUD = 0,
    currentCatScroll = 0
  let clickKey = '',
    clickTime = 0,
    toastId: number | undefined,
    searchIndex = -1,
    searchItems: Place[] = []
  const minimap = new Minimap(app, $<HTMLCanvasElement>('mini-map'), (p, q) => {
    if (ctl.tour) ctl.takeover()
    if (tab === 'nav' && nav.picking && q) {
      nav.choose(q.id)
      return
    }
    closeOptions()
    if (q) select(q)
    else {
      if (tab === 'place') closePanel()
      if (ctl.mode === 'walk') ctl.switchMode('walk', p)
      else ctl.locate(p, Math.min(370, Math.max(110, ctl.pose.radius * 0.65)))
    }
    if (mobile || openLarge) {
      openLarge = false
      syncMap()
    }
  })
  const nav = new Navigation(app, panel, info)
  const pins = [...document.querySelectorAll<HTMLButtonElement>('[data-pin]')].map(el => ({
    el,
    q: data.byId.get(el.dataset.pin!)!,
  }))
  const weatherBtn = $('weather-open')
  function info(value: string) {
    const snack = $('snack')
    snack.textContent = value
    snack.hidden = false
    if (toastId !== undefined) clearTimeout(toastId)
    toastId = window.setTimeout(() => (snack.hidden = true), 3200)
  }
  function syncMap() {
    $('minimap').classList.toggle('fold', !s.map)
    $('minimap').classList.toggle('large', s.map && openLarge)
    const btn = document.querySelector<HTMLButtonElement>('[data-do="enlarge-map"]')!
    btn.innerHTML = icon(openLarge ? 'Shrink' : 'Expand', 15)
    btn.title = openLarge ? '还原小地图' : '展开小地图'
    btn.ariaLabel = btn.title
    minimap.draw(app.elapsed, true)
  }
  function sync() {
    root.dataset.mode = ctl.mode
    root.dataset.drawer = tab
    document.documentElement.classList.toggle('dark', s.dark)
    quick.classList.toggle('folded', folded)
    quick.querySelector('button')!.setAttribute('aria-expanded', String(!folded))
    quick.hidden = !!tab || !pop.hidden || ctl.mode !== 'orbit'
    panel.hidden = !tab
    tools.hidden = !popup
    root.classList.toggle('options-open', !!popup)
    root.classList.toggle('locked', ctl.locked)
    const walking = ctl.mode === 'walk',
      flying = ctl.mode === 'fly'
    for (let el of root.querySelectorAll<HTMLElement>('.mode')) {
      const sel = el.dataset.do === (tab === 'nav' ? 'nav' : ctl.mode)
      el.classList.toggle('active', sel)
      el.setAttribute('aria-pressed', String(sel))
    }
    for (let el of root.querySelectorAll<HTMLElement>('.landmark'))
      el.classList.toggle('current', el.dataset.go === active?.id)
    const tagButton = root.querySelector<HTMLButtonElement>('[data-do="toggle-tags"]')!
    tagButton.setAttribute('aria-pressed', String(s.labels))
    tagButton.classList.toggle('muted', !s.labels)
    tagButton.innerHTML = icon(s.labels ? 'MapPin' : 'EyeOff', 20)
    weatherBtn.innerHTML = weatherPart(s)
    weatherBtn.classList.toggle('selected', popup === 'weather')
    root.querySelector('[data-do="settings"]')!.classList.toggle('selected', popup === 'settings')
    $('hud').hidden = !s.showStats
    $('crosshair').hidden = !ctl.locked
    $('sticks').hidden = !(flying || walking)
    $('flight-lift').hidden = !flying
    $('rail').hidden = walking || flying
    hint.hidden = !walking && !flying
    $('tour-card').hidden = !ctl.tour
    hint.innerHTML =
      walking || flying
        ? '<span class="tip">' +
          (mobile
            ? '摇杆移动 · 拖动观察'
            : 'WASD 移动 · Shift 加速 · ' + (ctl.locked ? 'Esc 释放鼠标' : '点击场景锁定鼠标')) +
          (flying
            ? ' · ' + (mobile ? '' : 'Q / E 升降 · ') + Math.round(ctl.speed * s.speed) + ' m/s'
            : '') +
          '</span><span id="route-remain"></span>'
        : ''
    syncMap()
  }
  const setFraming = () => {
    const r = panel.getBoundingClientRect()
    const place = tab === 'place' || (tab === 'nav' && !!nav.current)
    const portrait = innerWidth <= 760 && innerHeight > 550
    const sx = place && !portrait ? -Math.min((r.width + 18) * 0.42, innerWidth * 0.18) : 0
    const sy = place && portrait ? Math.min((r.height + 50) * 0.46, innerHeight * 0.215) : 0
    ctl.frameAim.set(sx, sy)
  }
  const observer = new ResizeObserver(setFraming)
  observer.observe(panel)
  window.addEventListener('resize', setFraming)
  function closeOptions() {
    popup = ''
    tools.hidden = true
    tools.innerHTML = ''
    sync()
  }
  function unselect() {
    active = undefined
    minimap.focus = undefined
    hovered = undefined
    app.pick.highlight()
    peek.hidden = true
  }
  function closePanel(keep = false) {
    if (tab === 'nav' && !keep) nav.clear()
    unselect()
    tab = ''
    panel.hidden = true
    panel.innerHTML = ''
    sync()
  }
  function dismissSearch() {
    pop.hidden = true
    pop.innerHTML = ''
    searchIndex = -1
    searchItems = []
    input.parentElement?.classList.remove('typing')
    sync()
  }
  function setPopup(kind: Popup) {
    if (ctl.locked) ctl.unlock()
    if (popup === kind || !kind) {
      closeOptions()
      return
    }
    if (!pop.hidden) dismissSearch()
    if (mobile && tab) closePanel()
    popup = kind
    tools.innerHTML =
      kind === 'weather' ? weatherPanel(s) : kind === 'settings' ? settingsPanel(s) : helpPanel()
    tools.scrollTop = 0
    sync()
  }
  function openDrawer(kind: Drawer) {
    if (!pop.hidden) dismissSearch()
    if (mobile || popup === 'help') closeOptions()
    if (ctl.tour) ctl.takeover()
    if (ctl.mode !== 'orbit') ctl.switchMode('orbit')
    if (tab === 'nav' && kind !== 'nav') nav.clear()
    if (kind !== 'place') unselect()
    tab = kind
    panel.hidden = false
    panel.scrollTop = 0
    sync()
  }
  function select(q: Place, close = false) {
    if (!q) return
    if (tab === 'nav' && nav.picking) {
      nav.choose(q.id)
      return
    }
    if (nav.current) nav.clear()
    input.value = ''
    openDrawer('place')
    active = q
    photoIndex = 0
    minimap.focus = q
    app.pick.highlight()
    refreshHover = false
    hovered = undefined
    peek.hidden = true
    app.canvas.style.cursor = ''
    app.go(q, close)
    panel.innerHTML = details(app, q)
    panel.scrollTop = 0
    panel.classList.toggle('with-image', !!$('images'))
    sync()
  }
  function changePhoto(dir: number) {
    if (!active) return
    const { photos } = media(app, active)
    if (!photos.length) return
    photoIndex = (photoIndex + dir + photos.length) % photos.length
    const html = figure(photos[photoIndex], photoIndex, photos.length)
    if ($('images')) $('images').innerHTML = html
    if (dialog.open) $('light-content').innerHTML = html
  }
  function search() {
    if (ctl.locked) ctl.unlock()
    if (mobile && tab) closePanel()
    if (popup) closeOptions()
    searchIndex = -1
    let q = input.value
    searchItems = q ? findPlaces(data.places, q) : MAIN.map(([id]) => data.byId.get(id)!)
    pop.innerHTML =
      '<div class="list-sub">' +
      (q ? '搜索结果' : '常用地点') +
      '</div>' +
      (results(searchItems) || '<p class="empty">没有找到匹配地点，可试试“一教”或“精谱”。</p>')
    pop.hidden = false
    pop.scrollTop = 0
    input.parentElement?.classList.add('typing')
    sync()
  }
  function catalogue() {
    openDrawer('catalogue')
    const cats = [
      '地标',
      '全部',
      '教学',
      '科研',
      '行政',
      '文化',
      '校门',
      '餐饮',
      '住宿',
      '服务',
      '体育',
      '景观',
      '桥梁',
    ]
    const list =
      category === '地标'
        ? data.places.filter(
            q => q.degree === 1 || q.profile === 'stadium' || q.id === 'w351181088' || q.id === 'r3905613',
          )
        : data.places.filter(q => category === '全部' || q.category === category)
    panel.innerHTML =
      sectionHead('校园地点', 'Layers') +
      '<div class="categories">' +
      cats
        .map(
          c =>
            '<button data-cat="' +
            c +
            '" class="' +
            (c === category ? 'chosen' : '') +
            '">' +
            c +
            '</button>',
        )
        .join('') +
      '</div><div class="list-sub">' +
      list.length +
      ' 个地点</div><div class="result-list">' +
      results(list) +
      '</div>'
    panel.querySelector('.categories')!.scrollLeft = currentCatScroll
  }
  function directions(dest?: Place) {
    const here = ctl.mode === 'walk' || ctl.mode === 'fly'
    openDrawer('nav')
    if (dest) {
      nav.origin = here ? 'here' : dest.id === 'southgate' ? 'w544282891' : 'southgate'
      nav.dest = dest.id
      nav.current = null
    }
    nav.open()
    if (dest) nav.compute()
  }
  function startMode(next: 'orbit' | 'walk' | 'fly') {
    const q = active
    closeOptions()
    if (ctl.tour) ctl.takeover()
    closePanel(!!nav.current)
    const landing = next === 'walk' && q ? ctl.landing(q) : undefined
    ctl.switchMode(next, landing?.pos, landing?.target)
    if (next === 'orbit' && nav.current) {
      directions()
      app.controls.frame(nav.current)
    }
    if (!mobile && next !== 'orbit') ctl.canvas.focus({ preventScroll: true })
    sync()
  }
  function updateTour() {
    const t = ctl.tour
    if (!t) {
      if (!tour.hidden) {
        tour.hidden = true
        tour.innerHTML = ''
        if (!nav.current) app.trail.set(null)
      }
      sync()
      return
    }
    const r = t.routes[t.index]
    app.trail.set(r)
    tour.innerHTML =
      '<div class="tour-title"><small>校园导览 ' +
      (t.index + 1) +
      ' / ' +
      t.routes.length +
      '</small><strong>' +
      text(nav.name(r.start)) +
      ' ' +
      icon('ArrowRight', 16) +
      ' ' +
      text(nav.name(r.end)) +
      '</strong></div><div class="tour-tools">' +
      ib('tour-prev', 'SkipBack', '上一站', 'small', 18) +
      ib(
        'tour-pause',
        t.paused ? 'Play' : 'Pause',
        t.paused ? '继续导览' : '暂停导览',
        'round-accent',
        17,
      ) +
      ib('tour-next', 'SkipForward', '下一站', 'small', 18) +
      '<button class="tour-pace" data-do="tour-speed">' +
      t.pace +
      '×</button>' +
      ib('tour-close', 'X', '退出导览', 'small', 18) +
      '</div><div class="progress"><i id="tour-progress"></i></div>'
    sync()
  }
  function tourStart() {
    if (ctl.tour) {
      ctl.pauseTour()
      return
    }
    closePanel()
    closeOptions()
    nav.clear()
    ctl.beginTour(tourIds)
    updateTour()
  }
  function selectModeHome(top = false) {
    if (ctl.tour) ctl.takeover()
    closePanel()
    closeOptions()
    nav.clear()
    if (top) ctl.top()
    else ctl.overview()
  }
  function weather(v?: number) {
    if (v != null) s.hour = v
    weatherBtn.innerHTML = weatherPart(s)
    if ($('time-display')) $('time-display').textContent = formatTime(s.hour)
    if ($('hour')) $<HTMLInputElement>('hour').value = String(s.hour)
    tools
      .querySelectorAll<HTMLElement>('[data-hour]')
      .forEach(e => e.classList.toggle('chosen', Math.abs(s.hour - Number(e.dataset.hour)) < 0.021))
  }
  const actions: Record<string, () => void> = {
    home: () => selectModeHome(),
    top: () => selectModeHome(true),
    landmarks: () => {
      folded = !folded
      sync()
    },
    'zoom-in': () => ctl.zoom(0.69),
    'zoom-out': () => ctl.zoom(1 / 0.69),
    north: () => ctl.north(),
    search: () => {
      input.focus()
      input.select()
      search()
    },
    'clear-search': () => {
      input.value = ''
      input.blur()
      dismissSearch()
    },
    close: () => {},
    catalogue,
    settings: () => setPopup('settings'),
    weather: () => setPopup('weather'),
    help: () => setPopup('help'),
    'toggle-tags': () => {
      s.labels = !s.labels
      app.persist()
      sync()
    },
    'fold-map': () => {
      s.map = !s.map
      openLarge = false
      syncMap()
      app.persist()
    },
    'enlarge-map': () => {
      openLarge = !openLarge
      syncMap()
    },
    'reset-weather': () => {
      s.weather = DEFAULTS.weather
      s.season = DEFAULTS.season
      s.hour = DEFAULTS.hour
      tools.innerHTML = weatherPanel(s)
      sync()
    },
    fullscreen: async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
        else await document.exitFullscreen()
      } catch {
        info('浏览器暂不支持全屏，可使用 F11')
      }
    },
    orbit: () => startMode('orbit'),
    walk: () => startMode('walk'),
    fly: () => startMode('fly'),
    nav: () => {
      if (tab === 'nav') closePanel()
      else directions()
    },
    tour: tourStart,
    'tour-close': () => ctl.takeover(),
    'tour-pause': () => ctl.pauseTour(),
    'tour-speed': () => {
      if (ctl.tour) {
        let t = ctl.tour
        t.pace = t.pace === 1 ? 2 : t.pace === 2 ? 0.5 : 1
        updateTour()
      }
    },
    'tour-prev': () => ctl.seekTour((ctl.tour?.index || 0) - 1),
    'tour-next': () => ctl.seekTour((ctl.tour?.index || 0) + 1),
    'prev-photo': () => changePhoto(-1),
    'next-photo': () => changePhoto(1),
    'view-photo': () => {
      if (!dialog.open) dialog.showModal()
      changePhoto(0)
    },
    'close-photo': () => dialog.close(),
    near: () => {
      if (active) {
        app.go(active, true)
        if (mobile) closePanel()
      }
    },
    locate: () => {
      if (active) app.go(active)
    },
    arrive: () => {
      if (active?.access) startMode('walk')
    },
    directions: () => {
      if (active) directions(active)
    },
    swap: () => {
      if (nav.origin === 'here') {
        info('请先选定一个地点作为起点')
        return
      }
      const [a, b] = [nav.origin, nav.dest]
      nav.origin = b
      nav.dest = a
      const route = !!nav.current
      nav.clear()
      nav.open()
      if (route) nav.compute()
    },
    here: () => {
      nav.origin = 'here'
      nav.clear()
      nav.open()
    },
    calculate: () => nav.compute(),
    'clear-route': () => nav.clear(),
    'route-view': () => {
      if (nav.current) ctl.frame(nav.current)
    },
    'start-walk': () => {
      const r = nav.current
      if (!r) return
      closePanel(true)
      ctl.switchMode('walk', r.path[0], r.path[Math.min(3, r.path.length - 1)])
    },
  }
  root.addEventListener('click', ev => {
    const btn = (ev.target as Element).closest<HTMLElement>('button')
    if (!btn) return
    const d = btn.dataset
    if (d.go) {
      select(data.byId.get(d.go)!)
      return
    }
    if (d.do === 'close') {
      if (tools.contains(btn)) closeOptions()
      else closePanel()
      return
    }
    if (d.cat) {
      currentCatScroll = panel.querySelector('.categories')!.scrollLeft
      category = d.cat
      catalogue()
      return
    }
    if (d.destination) {
      nav.choose(d.destination)
      return
    }
    if (d.do) {
      actions[d.do]?.()
      return
    }
    if (d.season || d.weather) {
      if (d.season) s.season = d.season as Season
      if (d.weather) s.weather = d.weather as Weather
      tools.innerHTML = weatherPanel(s)
      sync()
      return
    }
    if (d.hour) {
      weather(+d.hour)
      return
    }
    if (d.quality || d.pref) {
      if (d.quality) s.quality = Number(d.quality) as Quality
      if (d.pref) {
        const key = d.pref as
          | 'dark'
          | 'labels'
          | 'trees'
          | 'life'
          | 'shadows'
          | 'showStats'
          | 'map'
          | 'motion'
        s[key] = !s[key]
        if (key === 'dark') minimap.paint()
      }
      const y = tools.querySelector('.content')?.scrollTop || 0
      tools.innerHTML = settingsPanel(s)
      tools.querySelector('.content')!.scrollTop = y
      app.persist()
      sync()
      return
    }
  })
  root.addEventListener('input', ev => {
    const e = ev.target as HTMLInputElement
    if (e.id === 'hour') weather(Number(e.value))
    if (e.id === 'movement-speed') {
      s.speed = Number(e.value)
      $('speed-display').textContent = s.speed.toFixed(1) + '×'
      app.persist()
    }
  })
  document.addEventListener('pointerdown', e => {
    const target = e.target as HTMLElement
    if (!target.closest('.search') && !pop.hidden) dismissSearch()
    if (popup && !target.closest('#options,#tools,#credits')) closeOptions()
    if (
      tab === 'nav' &&
      nav.picking &&
      !target.closest('#candidates,[data-point],#world,[data-pin],#mini-map')
    )
      nav.hideMatches()
  })
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close()
  })
  document.addEventListener('fullscreenchange', () => {
    const b = root.querySelector<HTMLButtonElement>('.expand-screen')!
    b.innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize', 20)
    b.title = document.fullscreenElement ? '退出全屏' : '全屏'
    b.setAttribute('aria-label', b.title)
  })
  input.addEventListener('focus', search)
  input.addEventListener('input', search)
  input.addEventListener('keydown', e => {
    if (e.isComposing) return
    if (e.key === 'Enter' && searchItems.length) {
      select(searchItems[Math.max(0, searchIndex)])
      input.blur()
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!searchItems.length) return
      searchIndex =
        (searchIndex + (e.key === 'ArrowDown' ? 1 : -1) + searchItems.length) % searchItems.length
      pop.querySelectorAll('.result').forEach((el, i) => {
        el.classList.toggle('key-on', i === searchIndex)
        if (i === searchIndex) el.scrollIntoView({ block: 'nearest' })
      })
    }
  })
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
    if (dialog.open) {
      if (e.key === 'ArrowLeft') changePhoto(-1)
      if (e.key === 'ArrowRight') changePhoto(1)
      return
    }
    if (e.key === 'Escape') {
      if (ctl.locked) {
        ctl.unlock()
        return
      }
      if (!pop.hidden) {
        dismissSearch()
        input.blur()
      } else if (popup) closeOptions()
      else if (openLarge) {
        openLarge = false
        syncMap()
      } else if (tab) closePanel()
      else if (ctl.tour) ctl.takeover()
      return
    }
    if (e.target instanceof HTMLInputElement) return
    if (e.key === '/') {
      e.preventDefault()
      input.focus()
    }
    if (e.key.toLowerCase() === 'h') selectModeHome()
    if (e.key === '?' || e.key === 'F1') {
      e.preventDefault()
      setPopup('help')
    }
  })
  ctl.onPin = id => select(data.byId.get(id)!)
  ctl.onClick = (x, y, dbl) => {
    if (ctl.tour) {
      ctl.takeover()
      return
    }
    const target = app.pick.hit(ctl.camera, x, y)
    if (dbl && clickKey && performance.now() - clickTime < 460) {
      select(data.byId.get(clickKey)!, true)
      return
    }
    if (target) {
      clickKey = target.id
      clickTime = performance.now()
      select(target, dbl)
    } else if (dbl) {
      const p = ctl.groundHit(x, y)
      if (p) ctl.locate(p, Math.min(165, ctl.pose.radius * 0.63))
    } else if (tab === 'place') closePanel()
  }
  ctl.onHover = (x, y) => {
    hoverX = x
    hoverY = y
    refreshHover = true
  }
  ctl.onMode = () => {
    if (!ctl.tour && app.trail.route && !nav.current) app.trail.set(null)
    sync()
  }
  ctl.onTour = () => updateTour()
  ctl.onLock = () => sync()
  ctl.onManual = () => {
    if (mobile && tab === 'place') closePanel()
  }
  const stick = $('stick')
  const stickMove = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect()
    let a = ((e.clientX - r.left - r.width / 2) * 2) / (r.width - 27),
      b = ((e.clientY - r.top - r.height / 2) * 2) / (r.height - 27)
    const n = Math.max(1, Math.hypot(a, b))
    a /= n
    b /= n
    ctl.stick = [a, b]
    stick.querySelector('i')!.style.transform = 'translate(' + a * 29 + 'px,' + b * 29 + 'px)'
  }
  stick.onpointerdown = e => {
    stick.setPointerCapture(e.pointerId)
    stickMove(e)
  }
  stick.onpointermove = e => {
    if (stick.hasPointerCapture(e.pointerId)) stickMove(e)
  }
  stick.onlostpointercapture = () => {
    ctl.stick = [0, 0]
    stick.querySelector('i')!.style.transform = ''
  }
  root.querySelectorAll<HTMLButtonElement>('#flight-lift button').forEach(e => {
    const key = e.dataset.do === 'ascend' ? 'KeyE' : 'KeyQ'
    e.onpointerdown = v => {
      e.setPointerCapture(v.pointerId)
      ctl.held.add(key)
    }
    e.onlostpointercapture = () => ctl.held.delete(key)
  })
  function placeNode(el: HTMLElement, p: Point, y: number) {
    let v = app.project(p, y)
    el.hidden = !v.visible
    if (v.visible)
      el.style.transform =
        'translate3d(' + Math.round(v.x) + 'px,' + Math.round(v.y) + 'px,0) translate(-50%,-100%)'
  }
  function labels() {
    let spots: Point[] = []
    const w = innerWidth,
      h = innerHeight
    const viewing = ctl.mode === 'orbit' || ctl.mode === 'fly'
    const placeCap = mobile ? 3 : ctl.camera.position.y < 45 ? 4 : ctl.camera.position.y > 900 ? 10 : 8
    for (let { q, el } of pins) {
      if (
        !s.labels ||
        !viewing ||
        !q ||
        spots.length >= placeCap ||
        (ctl.mode === 'orbit' && ctl.pose.radius < 115) ||
        ctl.camera.position.y < 22
      ) {
        el.hidden = true
        continue
      }
      if (app.trail.route && (q.id === app.trail.route.start || q.id === app.trail.route.end)) {
        el.hidden = true
        continue
      }
      let c = q.center
      if (q.id === 'westgate') c = [-395, 313]
      let { x, y, visible } = app.project(c, q.height + 1.8)
      const v = ctl.camera.position
      const dist = distance([v.x, v.z], c)
      if (
        dist > Math.max(350, ctl.camera.position.y * 2.63) ||
        (dist < 54 && Math.abs(v.y - q.height) < 12)
      )
        visible = false
      if (x < 76 || x > w - 85 || y < 122 || y > h - 108) visible = false
      if (!quick.hidden && x < (folded ? 180 : 255) && y < (folded ? 205 : 620)) visible = false
      if (tab && (w <= 760 ? y > h * 0.45 : x < 418)) visible = false
      if (popup && x > w - 414 && y < h - 80) visible = false
      if (x > w - 285 && y > h - 241 && s.map) visible = false
      if (spots.some(a => Math.abs(a[0] - x) < 119 && Math.abs(a[1] - y) < 60)) visible = false
      el.hidden = !visible
      if (!visible) continue
      el.style.transform =
        'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-100%)'
      el.classList.toggle('active', active?.id === q.id)
      spots.push([x, y])
    }
    const r = app.trail.route
    if (!r || ctl.mode === 'walk') {
      $('startPin').hidden = $('endPin').hidden = true
    } else {
      placeNode($('startPin'), r.path[0], 3.2)
      placeNode($('endPin'), r.path.at(-1)!, 3.2)
    }
  }
  app.onFrame = (_, t) => {
    minimap.draw(t)
    if (refreshHover || (ctl.moving && hovered)) {
      refreshHover = false
      const p =
        hoverX < 0 || ctl.moving || ctl.mode !== 'orbit' || ctl.transitioning
          ? undefined
          : app.pick.hit(ctl.camera, hoverX, hoverY)
      if (hovered !== p || (!p && !peek.hidden)) {
        hovered = p
        app.pick.highlight(p)
        app.canvas.style.cursor = p ? 'pointer' : ''
        peek.hidden = !p
        if (p) peek.textContent = p.name
      }
      if (p)
        peek.style.transform =
          'translate(' +
          Math.min(hoverX + 17, innerWidth - peek.offsetWidth - 12) +
          'px,' +
          (hoverY > 50 ? hoverY - 41 : hoverY + 22) +
          'px)'
    }
    if (ctl.moving || t - lastHUD > 0.16) labels()
    $('north-arrow').style.transform = 'rotate(' + -ctl.compass + 'rad)'
    if (ctl.tour && $('tour-progress')) {
      const tr = ctl.tour
      $('tour-progress').style.transform = 'scaleX(' + tr.metres / (tr.routes[tr.index].length || 1) + ')'
    }
    if (t - lastHUD < 0.16) return
    lastHUD = t
    if (ctl.mode === 'walk' && nav.current) {
      const near = closestOnRoute(ctl.target, nav.current)
      const left = Math.max(0, nav.current.length - near.s)
      $('route-remain').textContent =
        near.d > 20 ? '距离路线 ' + formatM(near.d) : left < 5 ? '已到达目的地' : '剩余 ' + formatM(left)
    }
    if ($('live-time')?.textContent !== formatTime(s.hour)) weatherBtn.innerHTML = weatherPart(s)
    if (s.showStats) {
      const f = app.stats
      $('hud').innerHTML =
        '<b>' +
        f.fps +
        ' FPS</b> · ' +
        f.ms.toFixed(1) +
        ' ms<br>' +
        f.res +
        ' · ' +
        f.calls +
        ' 次绘制<br>' +
        Math.round(f.triangles / 1000) +
        'k 三角形'
    }
    const metre =
      (2 *
        Math.tan((ctl.camera.fov * Math.PI) / 360) *
        (ctl.mode === 'orbit' ? ctl.pose.radius : Math.max(3.4, ctl.camera.position.y * 1.6))) /
      innerHeight
    let step = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(k => k / metre >= 41) || 1000
    $('scale-num').textContent = step + ' m'
    $('scale-line').style.width = Math.round(step / metre) + 'px'
  }
  sync()
  labels()
}
