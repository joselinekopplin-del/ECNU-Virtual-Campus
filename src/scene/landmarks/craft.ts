/**
 * Indexed geometry writer. One draw per material class instead of one draw per
 * window, brick, post or tile. Coordinates supplied to this file are local
 * metres. The exported group contains world coordinates without a root offset.
 */
import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  ShapeUtils,
  SRGBColorSpace,
  Vector2,
} from 'three'
import { shadeGlazing, shadeLettering, shadeStone } from './finish.ts'
import type { LandmarkContext, LandmarkKind, P, Ring } from './plan.ts'
import {
  add,
  angleOf,
  area,
  axis,
  circle,
  mix,
  mul,
  normal,
  plus,
  rect,
  ribbon,
  rot,
  span,
  sub,
  unit,
} from './plan.ts'

export type V = [number, number, number]
export type Finish = 'stone' | 'metal' | 'glass' | 'lamp' | 'lettering'
type RGB = [number, number, number]
type UV = [number, number]
export const PALETTE = {
  silver: 0x9fa9ac,
  pale: 0xc8ccca,
  rail: 0x646e72,
  strip: 0x454f53,
  dark: 0x303d44,
  joint: 0x333e43,
  clear: 0x78949d,
  tint: 0x526e7b,
  glass: 0x617d89,
  door: 0x405662,
  shadow: 0x323a3d,
  eave: 0x777e7e,
  limestone: 0xcdbfae,
  lime: 0xe0ddd1,
  white: 0xe2e1da,
  concrete: 0xb7b3aa,
  rose: 0xc6a69a,
  copper: 0xa0593b,
  bronze: 0x93653c,
  gold: 0xdeba77,
  roof: 0x93948d,
  gravel: 0xaaa8a0,
  asphalt: 0x797d78,
  stone: 0xa39f97,
  slate: 0x5c666c,
}

const table = Array.from({ length: 256 }, (_, i) =>
  i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
)
const fromRGB = (i: number): RGB => [table[(i >> 16) & 255], table[(i >> 8) & 255], table[i & 255]]
const byte = (i: number) => Math.min(255, Math.max(0, Math.round(i)))
export const tone = (c: number, k: number): number =>
  (byte((c >> 16) * k) << 16) | (byte(((c >> 8) & 255) * k) << 8) | byte((c & 255) * k)
export const blend = (a: number, b: number, t: number): number =>
  (byte((a >> 16) * (1 - t) + (b >> 16) * t) << 16) |
  (byte(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t) << 8) |
  byte((a & 255) * (1 - t) + (b & 255) * t)
export const v3 = (p: P, y: number): V => [p[0], y, p[1]]
export function offsetPath(a: P, b: P, offset: number): [P, P] {
  const n = mul(normal(unit(sub(b, a))), offset)
  return [add(a, n), add(b, n)]
}

class Batch {
  xyz: number[] = []
  normal: number[] = []
  color: number[] = []
  uv: number[] = []
  roomLight: number[] = []
  indices: number[] = []
}

const UV_DEFAULT: UV[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]
const vec = (a: V, b: V): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const vm = (v: V, m: number): V => [v[0] * m, v[1] * m, v[2] * m]
const va = (v: V, w: V): V => [v[0] + w[0], v[1] + w[1], v[2] + w[2]]
const vv = (v: V): V => vm(v, 1 / (Math.hypot(...v) || 1))
const DOWN: V = [0, -1, 0]
const UP: V = [0, 1, 0]

interface Label {
  a: P
  b: P
  y0: number
  y1: number
  text: string
  color: number
  brush: boolean
  spaced: boolean
}

export class Craft {
  detail: boolean
  kind: LandmarkKind | 'admin'
  ctx: LandmarkContext
  private c: number
  private s: number
  private labels: Label[] = []
  private atlas: CanvasTexture | null = null
  private bins: Record<Finish, Batch> = {
    stone: new Batch(),
    metal: new Batch(),
    glass: new Batch(),
    lamp: new Batch(),
    lettering: new Batch(),
  }
  constructor(kind: LandmarkKind | 'admin', ctx: LandmarkContext) {
    this.kind = kind
    this.ctx = ctx
    this.detail = !!ctx.lod
    const theta = axis(kind, ctx)
    this.c = Math.cos(theta)
    this.s = Math.sin(theta)
  }

  /** Winding is corrected with the optional outward hint without altering UVs. */
  face(points: V[], color: number, mat: Finish = 'stone', outward?: V, dim?: number[], uv?: UV[]) {
    const bin = this.bins[mat]
    let n = cross(vec(points[0], points[1]), vec(points[0], points[2]))
    const len = Math.hypot(...n)
    if (len < 1e-9) return
    const flip = !!outward && dot(n, outward) < 0
    n = vm(n, (flip ? -1 : 1) / len)
    const nx = this.c * n[0] - this.s * n[2],
      nz = this.s * n[0] + this.c * n[2]
    const [r, g, b] = fromRGB(color)
    const [ox, oz] = this.ctx.center
    const i = bin.xyz.length / 3
    let lum = 0
    if (mat === 'glass') {
      const l = points[0],
        u = points[2]
      const seed = Math.abs(
        ((Math.floor((l[0] + u[0]) / 7.38) * 18539) ^
          (Math.floor((l[2] + u[2]) / 7.81) * 31907) ^
          (Math.floor((l[1] + u[1]) / 7.84) * 12269)) %
          127,
      )
      lum = seed < 48 ? 0.095 + seed * 0.002 : 0.771 + (seed % 23) * 0.018
    }
    for (let j = 0; j < points.length; ++j) {
      const p = points[j],
        k = dim?.[j] ?? 1
      bin.xyz.push(ox + this.c * p[0] - this.s * p[2], p[1], oz + this.s * p[0] + this.c * p[2])
      bin.normal.push(nx, n[1], nz)
      bin.color.push(r * k, g * k, b * k)
      if (mat === 'glass') bin.roomLight.push(lum)
      if (mat === 'lettering') bin.uv.push(...(uv?.[j] ?? UV_DEFAULT[j]))
    }
    if (flip) bin.indices.push(i, i + 2, i + 1)
    else bin.indices.push(i, i + 1, i + 2)
    if (points.length === 4) {
      if (flip) bin.indices.push(i, i + 3, i + 2)
      else bin.indices.push(i, i + 2, i + 3)
    }
  }

  /** A point sequence a to b has its visible normal at +90° in the x,z plane. */
  panel(
    a: P,
    b: P,
    lo: number,
    hi: number,
    color: number,
    mat: Finish = 'stone',
    offset = 0,
    bottom = 1,
    top = 1,
  ) {
    if (hi <= lo) return
    if (offset !== 0) [a, b] = offsetPath(a, b, offset)
    this.face(
      [v3(a, lo), v3(b, lo), v3(b, hi), v3(a, hi)],
      color,
      mat,
      undefined,
      bottom !== 1 || top !== 1 ? [bottom, bottom, top, top] : undefined,
    )
  }
  /** Inset/extruded flat in a facade's own u,v frame. Five faces, no hidden back. */
  trim(
    a: P,
    b: P,
    lo: number,
    hi: number,
    back: number,
    front: number,
    color: number,
    mat: Finish = 'metal',
  ) {
    if (front <= back || hi <= lo) return
    const [a1, b1] = offsetPath(a, b, front)
    this.panel(a1, b1, lo, hi, color, mat)
    if (!this.detail && front - back < 0.21) return
    const [a0, b0] = offsetPath(a, b, back)
    this.panel(a0, a1, lo, hi, color, mat)
    this.panel(b1, b0, lo, hi, color, mat)
    this.face([v3(a1, hi), v3(b1, hi), v3(b0, hi), v3(a0, hi)], color, mat, UP)
    this.face([v3(a0, lo), v3(b0, lo), v3(b1, lo), v3(a1, lo)], tone(color, 0.88), mat, DOWN)
  }

  /** Earcut triangulation supports concave envelopes and genuine open courts. */
  cap(ring: Ring, y: number, color: number, mat: Finish = 'stone', up = true, holes: Ring[] = []) {
    const project = (p: P) => new Vector2(p[0], p[1])
    const all = ring.concat(...holes)
    const tri = ShapeUtils.triangulateShape(
      ring.map(project),
      holes.map(h => h.map(project)),
    )
    for (const [i, j, k] of tri) {
      this.face([v3(all[i], y), v3(all[j], y), v3(all[k], y)], color, mat, up ? UP : DOWN)
    }
  }
  walls(
    ring: Ring,
    lo: number,
    hi: number,
    color: number,
    mat: Finish = 'stone',
    inward = false,
    k0 = 1,
    k1 = 1,
  ) {
    const flip = area(ring) > 0 !== inward
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      this.panel(flip ? b : a, flip ? a : b, lo, hi, color, mat, 0, k0, k1)
    }
  }
  solid(
    ring: Ring,
    lo: number,
    hi: number,
    color: number,
    mat: Finish = 'stone',
    topColor = color,
    bottom = true,
    holes: Ring[] = [],
  ) {
    this.walls(ring, lo, hi, color, mat, false, hi - lo > 2 ? 0.8 : 1, 1)
    for (const hole of holes) this.walls(hole, lo, hi, tone(color, 0.88), mat, true)
    this.cap(ring, hi, topColor, mat, true, holes)
    if (bottom && lo > 0.025) this.cap(ring, lo, tone(color, 0.85), mat, false, holes)
  }
  /** Rotated rectangular prism with optional top/bottom for roof equipment. */
  box(
    x: number,
    z: number,
    w: number,
    d: number,
    lo: number,
    hi: number,
    color: number,
    mat: Finish = 'stone',
    angle = 0,
    caps = true,
  ) {
    const c: P = [x, z]
    const ring = rect(-w / 2, -d / 2, w / 2, d / 2).map(p => add(c, rot(p, angle)))
    this.walls(ring, lo, hi, color, mat)
    if (caps) {
      this.face(
        ring.map(p => v3(p, hi)),
        color,
        mat,
        UP,
      )
      if (lo > 0.025)
        this.face(
          ring.map(p => v3(p, lo)),
          color,
          mat,
          DOWN,
        )
    }
  }
  line(
    a: P,
    b: P,
    lo: number,
    hi: number,
    width: number,
    color: number,
    mat: Finish = 'metal',
    caps = true,
  ) {
    const ring = ribbon(a, b, width)
    this.walls(ring, lo, hi, color, mat)
    if (caps) {
      this.face(
        ring.map(p => v3(p, hi)),
        color,
        mat,
        UP,
      )
      if (lo > 0.025)
        this.face(
          ring.map(p => v3(p, lo)),
          color,
          mat,
          DOWN,
        )
    }
  }
  cylinder(
    center: P,
    radius: number,
    lo: number,
    hi: number,
    color: number,
    mat: Finish = 'stone',
    segments = 12,
    caps = true,
  ) {
    const ring = circle(center, radius, segments)
    this.walls(ring, lo, hi, color, mat)
    if (caps) {
      for (let i = 0; i < segments; ++i) {
        const a = ring[i],
          b = ring[(i + 1) % segments]
        this.face([v3(center, hi), v3(a, hi), v3(b, hi)], color, mat, UP)
        if (lo > 0.025) this.face([v3(center, lo), v3(b, lo), v3(a, lo)], color, mat, DOWN)
      }
    }
  }
  /** Arbitrary two-point beam used for balustrades, roof trusses and ridge tiles. */
  beam(a: V, b: V, width: number, height: number, color: number, mat: Finish = 'metal', caps = false) {
    const t = vv(vec(a, b)),
      side = vv(cross(t, Math.abs(t[1]) > 0.995 ? [1, 0, 0] : UP))
    const v = vm(vv(cross(side, t)), height / 2),
      u = vm(side, width / 2)
    const k = [va(u, v), va(vm(u, -1), v), vm(va(u, v), -1), va(u, vm(v, -1))]
    for (let i = 0; i < 4; i++) {
      const p = k[i],
        q = k[(i + 1) % 4]
      this.face([va(a, p), va(a, q), va(b, q), va(b, p)], color, mat, va(p, q))
    }
    if (caps) {
      this.face(
        k.map(p => va(a, p)),
        color,
        mat,
        vm(t, -1),
      )
      this.face(
        k.map(p => va(b, p)),
        color,
        mat,
        t,
      )
    }
  }
  /** Ring of facade segments. Vertices should face outside as seen on plan. */
  edge(ring: Ring, fn: (a: P, b: P, i: number) => void, inward = false) {
    const flip = area(ring) > 0 !== inward
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      fn(flip ? b : a, flip ? a : b, i)
    }
  }
  label(a: P, b: P, lo: number, hi: number, text: string, color: number, brush = false, spaced = false) {
    if (!text) return
    this.labels.push({ a, b, y0: lo, y1: hi, text, color, brush, spaced })
  }
  private paintSigns() {
    if (!this.labels.length || typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    const row = this.detail ? 160 : 80
    canvas.width = this.detail ? 2048 : 1024
    canvas.height = row * this.labels.length
    const pen = canvas.getContext('2d')
    if (!pen) return
    const W = canvas.width
    for (const [i, item] of this.labels.entries()) {
      const { a, b, text, brush, spaced, y0, y1, color } = item
      const w = Math.min(W - 8, (row * span(a, b)) / (y1 - y0))
      const h = row * 0.88
      pen.save()
      pen.translate(W / 2, (i + 0.5) * row)
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      pen.font = brush
        ? '400 ' + h + 'px "STXingkai","KaiTi","STKaiti","FangSong",serif'
        : '600 ' + h + 'px "Microsoft YaHei","PingFang SC",Arial,sans-serif'
      pen.fillStyle = '#ffffff'
      const chars = Array.from(text)
      if (spaced) {
        const cell = w / chars.length
        for (let j = 0; j < chars.length; j++)
          pen.fillText(chars[j], -w / 2 + cell * (j + 0.5), h * 0.05, cell * 0.93)
      } else {
        pen.scale((w * 0.96) / Math.max(0.1, pen.measureText(text).width), 1)
        pen.fillText(text, 0, h * 0.03)
      }
      pen.restore()
      const u = (0.5 * w) / W
      const v0 = 1 - (i + 0.985) / this.labels.length,
        v1 = 1 - (i + 0.015) / this.labels.length
      const uv: UV[] = [
        [0.5 - u, v0],
        [0.5 + u, v0],
        [0.5 + u, v1],
        [0.5 - u, v1],
      ]
      if (brush && this.detail) {
        const [l, r] = offsetPath(a, b, -0.018)
        this.face(
          [v3(l, y0 - 0.027), v3(r, y0 - 0.027), v3(r, y1 - 0.027), v3(l, y1 - 0.027)],
          0x76542e,
          'lettering',
          undefined,
          undefined,
          uv,
        )
      }
      this.face([v3(a, y0), v3(b, y0), v3(b, y1), v3(a, y1)], color, 'lettering', undefined, undefined, uv)
    }
    this.atlas = new CanvasTexture(canvas)
    this.atlas.name = this.kind + '-signs'
    this.atlas.colorSpace = SRGBColorSpace
    this.atlas.anisotropy = 4
  }
  /** Geometry built in a Web Worker reuses the same finishes and local font atlas. */
  useLabels(labels: Label[]) {
    this.labels = labels
  }
  material(name: Finish) {
    const glass = name === 'glass',
      metal = name === 'metal'
    const mat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: glass ? 0.235 : metal ? 0.47 : 0.86,
      metalness: glass ? 0.33 : metal ? 0.29 : 0.02,
      envMapIntensity: glass ? 1.18 : 0.65,
    })
    mat.name = this.kind + '-' + name
    if (glass) shadeGlazing(mat)
    if (name === 'stone') {
      const gate = this.kind === 'westgate' || this.kind === 'southgate'
      shadeStone(
        mat,
        gate
          ? {
              x: this.ctx.center[0],
              z: this.ctx.center[1],
              c: this.c,
              s: this.s,
              west: this.kind === 'westgate',
            }
          : undefined,
      )
    }
    if (name === 'lamp') mat.userData.lamp = true
    if (name === 'lettering') {
      shadeLettering(mat)
      mat.map = this.atlas
      mat.alphaTest = 0.23
      mat.roughness = 0.46
      mat.metalness = 0.22
    }
    return mat
  }
  finish() {
    this.paintSigns()
    const root = new Group()
    root.name = this.kind + (this.detail ? '-near' : '-far')
    root.userData.landmark = this.kind
    root.userData.signs = this.labels
    for (const name of Object.keys(this.bins) as Finish[]) {
      const bin = this.bins[name]
      if (!bin.indices.length) continue
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(bin.xyz, 3))
      g.setAttribute('normal', new Float32BufferAttribute(bin.normal, 3))
      g.setAttribute('color', new Float32BufferAttribute(bin.color, 3))
      if (bin.roomLight.length) g.setAttribute('roomLight', new Float32BufferAttribute(bin.roomLight, 1))
      if (bin.uv.length) g.setAttribute('uv', new Float32BufferAttribute(bin.uv, 2))
      g.setIndex(bin.indices)
      g.computeBoundingBox()
      g.computeBoundingSphere()
      const mat = this.material(name)
      const mesh = new Mesh(g, mat)
      mesh.name = root.name + '-' + name
      mesh.castShadow = name !== 'lettering' && name !== 'lamp'
      mesh.receiveShadow = true
      root.add(mesh)
    }
    return root
  }
}

/** Facade helper. Horizontal distance measured along the edge, offset positive out. */
export class Wall {
  c: Craft
  a: P
  b: P
  d: P
  n: P
  length: number
  angle: number
  constructor(c: Craft, a: P, b: P) {
    this.c = c
    this.a = a
    this.b = b
    this.length = span(a, b)
    this.d = unit(sub(b, a))
    this.n = normal(this.d)
    this.angle = angleOf(a, b)
  }
  p(u: number, v = 0): P {
    return plus(plus(this.a, this.d, u), this.n, v)
  }
  panel(
    u: number,
    v: number,
    y0: number,
    y1: number,
    z: number,
    color: number,
    mat: Finish = 'stone',
    k0 = 1,
    k1 = 1,
  ) {
    this.c.panel(this.p(u, z), this.p(v, z), y0, y1, color, mat, 0, k0, k1)
  }
  trim(
    u: number,
    v: number,
    y0: number,
    y1: number,
    back: number,
    front: number,
    color: number,
    mat: Finish = 'metal',
  ) {
    this.c.trim(this.p(u), this.p(v), y0, y1, back, front, color, mat)
  }
  box(
    u: number,
    v: number,
    y0: number,
    y1: number,
    back: number,
    front: number,
    color: number,
    mat: Finish = 'stone',
  ) {
    this.c.line(
      this.p(u, (back + front) * 0.5),
      this.p(v, (back + front) * 0.5),
      y0,
      y1,
      front - back,
      color,
      mat,
    )
  }
  label(
    u: number,
    v: number,
    y0: number,
    y1: number,
    z: number,
    text: string,
    color: number,
    brush = false,
    spaced = false,
  ) {
    this.c.label(this.p(u, z), this.p(v, z), y0, y1, text, color, brush, spaced)
  }
}

export function along(a: P, b: P, t: number): P {
  return mix(a, b, t / span(a, b))
}
