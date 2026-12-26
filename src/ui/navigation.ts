import type { CampusApp } from '../engine'
import { findPlaces, formatM, formatETA } from '../data'
import { cmd, sectionHead } from './layout'
import { button as ib, icon, text, placeIcon } from './icons'
import type { Route } from '../route'
export class Navigation {
  origin = 'southgate'
  dest = 'w544282891'
  current: Route | null = null
  picking: 'origin' | 'dest' | null = null
  constructor(
    public app: CampusApp,
    public panel: HTMLElement,
    public info: (msg: string) => void,
  ) {}
  name(id: string) {
    return id === 'here' ? '当前位置' : this.app.data.byId.get(id)?.name || ''
  }
  node(id: string) {
    return id === 'here'
      ? this.app.router.nearest(this.app.controls.target, p => this.app.spatial.legal(p))
      : this.app.data.byId.get(id)?.node
  }
  open() {
    this.picking = null
    this.panel.innerHTML =
      sectionHead('步行导航', 'Route') +
      `
   <div class="content nav-content">
    <div class="waypoints"><div class="labels"><i></i><i></i><i></i></div>
     <div class="endpoints">
      <label><span>起点</span><input data-point="origin" id="from" aria-label="导航起点" value="${text(this.name(this.origin))}" autocomplete="off" placeholder="输入或选择起点"></label>
      <label><span>终点</span><input data-point="dest" id="to" aria-label="导航终点" value="${text(this.name(this.dest))}" autocomplete="off" placeholder="输入或选择终点"></label>
     </div>
     ${ib('swap', 'ArrowDownUp', '交换起终点', 'small', 18)}
    </div>
    <div id="candidates" hidden></div>
    <div class="nav-tools">${cmd('here', 'LocateFixed', '以当前位置出发', 'text-button')}${cmd('calculate', 'Navigation', '规划路线', 'primary')}</div>
    <div id="nav-out"></div>
   </div>`
    for (const input of this.panel.querySelectorAll<HTMLInputElement>('[data-point]')) {
      const tag = input.dataset.point as 'origin' | 'dest'
      input.onfocus = () => {
        this.picking = tag
        input.select()
        this.list('')
      }
      input.oninput = () => {
        this.picking = tag
        this.list(input.value)
      }
      input.onkeydown = e => {
        if (e.key === 'Enter') {
          const first = this.panel.querySelector<HTMLButtonElement>('#candidates [data-destination]')
          if (first) first.click()
          else this.info('没有找到匹配的地点')
          input.blur()
        }
      }
    }
    this.output()
  }
  list(q: string) {
    const c = this.panel.querySelector<HTMLElement>('#candidates')!
    const spots = this.app.data.places.filter(p => p.node != null)
    let results = q.trim()
      ? findPlaces(spots, q, 30)
      : [
          'southgate',
          'w544282891',
          'w288190693',
          'w288190697',
          'w535583343',
          'westgate',
          'w249854308',
          'w288194918',
          'w293675413',
          'w288190701',
          'w288190702',
        ].map(id => this.app.data.byId.get(id)!)
    c.innerHTML =
      results
        .map(
          v =>
            '<button data-destination="' +
            v.id +
            '">' +
            icon(placeIcon(v), 17) +
            text(v.name) +
            '</button>',
        )
        .join('') || '<p>没有相符的可达地点</p>'
    c.hidden = false
  }
  choose(id: string) {
    if (!this.picking || this.app.data.byId.get(id)?.node == null) return
    this[this.picking] = id
    this.current = null
    this.app.trail.set(null)
    this.open()
  }
  hideMatches() {
    if (!this.picking) return
    const field = this.panel.querySelector<HTMLInputElement>('[data-point="' + this.picking + '"]')
    if (field) {
      const match = findPlaces(
        this.app.data.places.filter(v => v.node != null),
        field.value,
        1,
      )[0]
      if (match && field.value.trim() && field.value !== this.name(this[this.picking])) {
        this[this.picking] = match.id
        this.current = null
        this.app.trail.set(null)
      }
      field.value = this.name(this[this.picking])
    }
    this.picking = null
    const list = this.panel.querySelector<HTMLElement>('#candidates')
    if (list) list.hidden = true
    this.output()
  }
  compute() {
    this.hideMatches()
    const start = this.node(this.origin),
      end = this.node(this.dest)
    if (start == null || end == null) {
      this.info('请选择可步行到达的起终点')
      return
    }
    if (start === end) {
      this.info('起点和终点已在同一位置')
      this.clear()
      return
    }
    const r = this.app.router.route(start, end, this.origin, this.dest)
    if (!r) {
      this.info('两地之间暂时没有经过核对的步行道路')
      return
    }
    this.current = r
    this.app.trail.set(r)
    this.output()
    this.app.controls.frame(r)
  }
  output() {
    const p = this.panel.querySelector<HTMLElement>('#nav-out')
    if (!p) return
    const r = this.current
    if (!r) {
      p.innerHTML =
        '<div class="nav-idle">' +
        icon('Footprints', 25) +
        '<p>选择起终点后，路线会沿校园道路和桥梁显示。</p></div>'
      return
    }
    const roads = new Map(this.app.data.campus.roads.map(q => [q.id, q]))
    const refs = new Map(
      this.app.data.graph.edges.map(([a, b], i) => [
        [a, b].sort((a, b) => a - b).join(','),
        this.app.data.graph.way[i],
      ]),
    )
    let via: string[] = []
    r.nodes.slice(1).forEach((node, i) => {
      let key = refs.get([node, r.nodes[i]].sort((a, b) => a - b).join(','))
      if (!key) return
      let q = roads.get(key)
      const name = q?.name && q.name !== 'walkstreet' ? q.name : q?.bridge ? '过桥' : ''
      if (name && name !== via.at(-1)) via.push(name)
    })
    p.innerHTML = `<div class="journey"><strong>${formatM(r.length)}</strong><span>步行约 ${formatETA(r.length)}</span></div>
    <div class="steps"><b>${text(this.name(r.start))}</b> ${via
      .slice(0, 7)
      .map(s => ' → ' + text(s))
      .join('')} → <b>${text(this.name(r.end))}</b></div>
    <p class="note">按附近道路的可达位置计算。校门开放、过街和施工情况以现场为准。</p>
    <div class="nav-tools">${cmd('clear-route', 'X', '清除', 'text-button')}${cmd('route-view', 'Scan', '全线')}${cmd('start-walk', 'Footprints', '开始步行', 'primary')}</div>`
  }
  clear() {
    this.current = null
    this.app.trail.set(null)
    this.output()
  }
}
