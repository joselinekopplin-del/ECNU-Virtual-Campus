import { clamp, contains, distance } from '../data'
import type { Point, Place } from '../data'
import type { CampusApp } from '../engine'
export class Minimap {
  private background = document.createElement('canvas')
  private layer: CanvasRenderingContext2D
  private clock = 0
  focus?: Place
  expanded = false
  constructor(
    public app: CampusApp,
    public canvas: HTMLCanvasElement,
    public jump: (p: Point, q?: Place) => void,
  ) {
    canvas.width = 544
    canvas.height = 424
    this.layer = canvas.getContext('2d')!
    this.paint()
    canvas.addEventListener('click', e => {
      let r = canvas.getBoundingClientRect()
      let p: Point = [
        ((e.clientX - r.left) / r.width) * 2016 - 1008,
        ((e.clientY - r.top) / r.height) * 1670 - 835,
      ]
      let q = this.app.data.campus.buildings.find(
        x => (x.solids || x.rings).some(a => contains(p, a)) || distance(x.center, p) < 18,
      )
      this.jump(p, q)
    })
  }
  paint() {
    const c = this.background,
      g = c.getContext('2d')!,
      { campus: data } = this.app.data
    const dark = this.app.options.dark
    c.width = 1452
    c.height = 1200
    g.scale(c.width / 2016, c.height / 1670)
    g.translate(1008, 835)
    g.fillStyle = dark ? '#343637' : '#e8e6dd'
    g.fillRect(-1008, -835, 2016, 1670)
    function trace(r: Point[], close = false) {
      g.moveTo(...r[0])
      for (let i = 1; i < r.length; i++) g.lineTo(...r[i])
      if (close) g.closePath()
    }
    function fill(polys: Point[][], color: string) {
      g.beginPath()
      for (let p of polys) trace(p, true)
      g.fillStyle = color
      g.fill('evenodd')
    }
    fill(data.boundary, dark ? '#47584c' : '#c3d9ab')
    for (let [p] of data.context) fill([p], dark ? '#42474b' : '#d9d4c8')
    for (let p of data.water) fill(p, dark ? '#5998b0' : '#85c5dc')
    for (let p of data.fields)
      for (let g1 of p.rings) fill(g1, p.profile === 'stadium' ? '#cc8b73' : dark ? '#789785' : '#86b391')
    for (let q of data.fields.filter(v => v.profile === 'stadium')) {
      g.save()
      g.translate(...q.center)
      g.rotate(q.angle)
      g.fillStyle = '#87b290'
      g.fillRect(-33, -53, 66, 106)
      g.restore()
    }
    for (let r of data.roads) {
      g.beginPath()
      trace(r.p)
      g.lineWidth = r.width * (r.kind === 'city' ? 2.45 : 1.83)
      g.strokeStyle = dark
        ? r.kind === 'city'
          ? '#888779'
          : '#90978b'
        : r.kind === 'city'
          ? '#fffefd'
          : '#f9f6ed'
      g.lineCap = 'round'
      g.stroke()
    }
    for (let b of data.buildings) {
      for (let poly of b.solids || b.rings) {
        fill(poly, dark ? '#c0b4a2' : '#c0aa93')
        g.lineWidth = 1.5
        g.strokeStyle = dark ? '#d3cfc1' : '#a39786'
        g.stroke()
      }
    }
    for (const p of data.rail) {
      g.beginPath()
      trace(p)
      g.lineWidth = 4
      g.setLineDash([10, 8])
      g.strokeStyle = dark ? '#a9aaa3' : '#a19c8f'
      g.stroke()
    }
    g.setLineDash([])
    g.font = 'bold 62px "Microsoft YaHei",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineWidth = 12
    g.strokeStyle = dark ? '#292d2e' : '#ffffffef'
    g.fillStyle = dark ? '#f7f7f1' : '#555850'
    g.lineJoin = 'round'
    const ann: [string, number, number][] = [
      ['图书馆', -203, 221],
      ['东操场', 215, -321],
      ['西门', -556, 330],
      ['南门', 42, 727],
      ['东门', 453, -132],
      ['北门', -120, -738],
    ]
    for (let [s, x, z] of ann) {
      g.strokeText(s, x, z)
      g.fillText(s, x, z)
    }
  }
  draw(t: number, force = false) {
    if (!this.app.options.map || (!force && t - this.clock < 1 / 30)) return
    this.clock = t
    const g = this.layer,
      c = this.canvas,
      ctl = this.app.controls
    const px = (p: Point) => [((p[0] + 1008) * c.width) / 2016, ((p[1] + 835) * c.height) / 1670] as Point
    g.drawImage(this.background, 0, 0, c.width, c.height)
    const route = this.app.trail.route
    if (route) {
      const v = route.path
      g.beginPath()
      g.moveTo(...px(v[0]))
      for (let i = 1; i < v.length; i++) g.lineTo(...px(v[i]))
      g.lineJoin = 'round'
      g.lineCap = 'round'
      g.lineWidth = 10
      g.strokeStyle = '#fffefa'
      g.stroke()
      g.lineWidth = 5.6
      g.strokeStyle = '#b22145'
      g.stroke()
    }
    const pin = (pos: Point, col: string) => {
      const p = px(pos)
      g.fillStyle = col
      g.strokeStyle = '#fff'
      g.lineWidth = 3
      g.beginPath()
      g.arc(p[0], p[1], 9.3, 0, Math.PI * 2)
      g.fill()
      g.stroke()
    }
    if (route) {
      pin(route.path[0], '#18684d')
      pin(route.path.at(-1)!, '#b0183e')
    } else if (this.focus) pin(this.focus.center, '#b21c3f')
    // The dot is the point being inspected. The arrow marks the projected eye, not the orbit pivot.
    const view = px(ctl.target),
      p = px([ctl.camera.position.x, ctl.camera.position.z])
    if (ctl.mode === 'orbit' && Math.hypot(view[0] - p[0], view[1] - p[1]) > 18) {
      g.save()
      g.lineWidth = 3
      g.setLineDash([5, 6])
      g.strokeStyle = 'rgba(33,104,190,.65)'
      g.beginPath()
      g.moveTo(...p)
      g.lineTo(...view)
      g.stroke()
      g.setLineDash([])
      g.fillStyle = '#3272c8'
      g.strokeStyle = '#fff'
      g.lineWidth = 2.5
      g.beginPath()
      g.arc(view[0], view[1], 6.7, 0, Math.PI * 2)
      g.fill()
      g.stroke()
      g.restore()
    }
    g.save()
    g.translate(clamp(p[0], 23, c.width - 23), clamp(p[1], 23, c.height - 23))
    g.rotate(ctl.compass)
    const grd = g.createRadialGradient(0, 0, 2, 0, 0, 64)
    grd.addColorStop(0, 'rgba(24,94,197,.48)')
    grd.addColorStop(1, 'rgba(24,94,197,.025)')
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 64, -Math.PI * 0.71, -Math.PI * 0.29)
    g.fillStyle = grd
    g.fill()
    g.fillStyle = '#216ed5'
    g.lineWidth = 4
    g.strokeStyle = '#fff'
    g.beginPath()
    g.moveTo(0, -20)
    g.lineTo(14, 13)
    g.lineTo(0, 8)
    g.lineTo(-14, 13)
    g.closePath()
    g.lineJoin = 'round'
    g.fill()
    g.stroke()
    g.restore()
  }
}
