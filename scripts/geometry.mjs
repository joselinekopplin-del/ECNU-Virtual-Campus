/** Small deterministic façade/terrain mesh compiler. All dimensions are metres.
 * COLOR_0 stores albedo in sRGB bytes; TEXCOORD_0 carries the surface and variation.
 * The runtime material decodes both. The indexed triangles also form standard glTF geometry.
 */
import { ShapeUtils, Vector2 } from 'three'
export const T = {
  plain: 0,
  glass: 1,
  brick: 2,
  wall: 3,
  roof: 4,
  metal: 5,
  ground: 6,
  road: 7,
  paving: 8,
  stone: 9,
  lamp: 10,
  bark: 11,
  plinth: 12,
  cloud: 13,
  paint: 14,
  bank: 15,
}
export const PI = Math.PI,
  TAU = Math.PI * 2
export const vec = (a, d = 1) => [Math.cos(a) * d, Math.sin(a) * d]
export const off = (c, a, x, z) => [
  c[0] + Math.cos(a) * x - Math.sin(a) * z,
  c[1] + Math.sin(a) * x + Math.cos(a) * z,
]
export const at = (p, y) => [p[0], y, p[1]]
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
export const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const rect = (p, w, d, a = 0) =>
  [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ].map(([x, z]) => off(p, a, x, z))
export const circle = (p, r, n = 16, a = 0, rz = r) =>
  Array.from({ length: n }, (_, i) => [
    p[0] + r * Math.cos((i * TAU) / n + a),
    p[1] + rz * Math.sin((i * TAU) / n + a),
  ])
export const signed = r =>
  r.reduce((a, p, i) => {
    let q = r[(i + 1) % r.length]
    return a + p[0] * q[1] - p[1] * q[0]
  }, 0) / 2
export function random(seed = 42) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return x / 4294967296
  }
}
export function tint(color, v) {
  let c = typeof color === 'string' ? parseInt(color.replace('#', ''), 16) : color
  const f = n => Math.min(255, Math.max(0, Math.round((n & 255) * v)))
  return f(c >> 16) * 65536 + f(c >> 8) * 256 + f(c)
}
const mag = (a, b, c) => Math.sqrt(a * a + b * b + c * c) || 1
const normal = (a, b, d) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2],
    u = d[0] - a[0],
    v = d[1] - a[1],
    w = d[2] - a[2]
  const A = y * w - z * v,
    B = z * u - x * w,
    C = x * v - y * u,
    m = mag(A, B, C)
  return [A / m, B / m, C / m]
}
export function edges(poly) {
  let all = []
  for (let k = 0; k < poly.length; k++) {
    let r = poly[k],
      sign = (signed(r) > 0 ? 1 : -1) * (k === 0 ? 1 : -1)
    for (let j = 0; j < r.length; j++) {
      let p = r[j],
        q = r[(j + 1) % r.length]
      if (sign > 0) [p, q] = [q, p]
      const a = angle(p, q),
        len = dist(p, q)
      if (len > 0.02)
        all.push({ p, q, a, len, c: along(p, q, 0.5), inner: k > 0, point: (x, z = 0) => off(p, a, x, z) })
    }
  }
  return all
}
export class Batch {
  constructor() {
    this.p = []
    this.n = []
    this.c = []
    this.uv = []
    this.i = []
  }
  get tris() {
    return this.i.length / 3
  }
  vertex(p, n, c, tag, seed) {
    if (typeof c === 'string') c = parseInt(c.replace('#', ''), 16)
    this.p.push(...p)
    this.n.push(...n)
    this.c.push((c >> 16) & 255, (c >> 8) & 255, c & 255, 255)
    this.uv.push(tag, seed)
  }
  quad(a, b, c, d, color, tag = 0, seed = 0) {
    const n = normal(a, b, d),
      i = this.p.length / 3
    for (const v of [a, b, c, d]) this.vertex(v, n, color, tag, seed)
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  plane(poly, y, color, tag = 0, seed = 0) {
    if (!poly.length || poly[0].length < 3) return
    const rings = poly.map(r => r.map(q => new Vector2(q[0], q[1])))
    const f = ShapeUtils.triangulateShape(rings[0], rings.slice(1))
    const k = this.p.length / 3
    for (let r of rings) for (let v of r) this.vertex([v.x, y, v.y], [0, 1, 0], color, tag, seed)
    for (const [a, b, c] of f) this.i.push(k + a, k + c, k + b)
  }
  /** front face points toward local +Z */
  panel(p, a, w, y0, y1, color, tag = 0, seed = 0) {
    if (w <= 0.001 || y1 <= y0) return
    const s = off(p, a, -w / 2, 0),
      t = off(p, a, w / 2, 0)
    this.quad(at(s, y0), at(t, y0), at(t, y1), at(s, y1), color, tag, seed)
  }
  strip(r, y0, y1, color, tag = 0, closed = true, seed = 0) {
    for (let j = 0; j < r.length - (closed ? 0 : 1); j++) {
      const a = r[j],
        b = r[(j + 1) % r.length]
      this.quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1), color, tag, seed)
    }
  }
  solid(poly, y0, y1, c, top = c, tag = T.wall, topTag = tag) {
    for (const e of edges(poly)) this.panel(e.c, e.a, e.len, y0, y1, c, tag)
    this.plane(poly, y1, top, topTag)
  }
  box(p, w, d, y0, y1, c, a = 0, tag = T.plain, bottom = true) {
    if (w <= 0.001 || d <= 0.001 || y1 <= y0) return
    let [A, B, C, D] = rect(p, w, d, a)
    const u = at(A, y0),
      v = at(B, y0),
      w0 = at(C, y0),
      x = at(D, y0)
    const U = at(A, y1),
      V = at(B, y1),
      W = at(C, y1),
      X = at(D, y1)
    this.quad(x, w0, W, X, c, tag)
    this.quad(w0, v, V, W, c, tag)
    this.quad(v, u, U, V, c, tag)
    this.quad(u, x, X, U, c, tag)
    this.quad(U, X, W, V, c, tag)
    if (bottom) this.quad(u, v, w0, x, c, tag)
  }
  rod(p, q, r, s, color, n = 7, tag = T.metal) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2],
      m = mag(dx, dy, dz)
    const a = dx / m,
      b = dy / m,
      c = dz / m,
      h = Math.sqrt(a * a + c * c)
    const u = h > 0.0001 ? [c / h, 0, -a / h] : [1, 0, 0]
    const v = [b * u[2], c * u[0] - a * u[2], -b * u[0]]
    let k = this.p.length / 3
    for (let i = 0; i < n; i++) {
      const t = (i * TAU) / n,
        dir = u.map((y, j) => y * Math.cos(t) + v[j] * Math.sin(t))
      this.vertex(
        p.map((x, j) => x + r * dir[j]),
        dir,
        color,
        tag,
        0,
      )
      this.vertex(
        q.map((x, j) => x + s * dir[j]),
        dir,
        color,
        tag,
        0,
      )
      let A = k + 2 * i,
        B = k + 2 * ((i + 1) % n)
      this.i.push(A, B, B + 1, A, B + 1, A + 1)
    }
  }
  pillar(p, r, y0, y1, c, n = 8, tag = T.wall) {
    this.rod(at(p, y0), at(p, y1), r, r, c, n, tag)
  }
  rim(poly, w, b, y0, y1, color, tag = 0) {
    for (const e of edges(poly)) this.box(off(e.c, e.a, 0, b), e.len + w * 0.55, w, y0, y1, color, e.a, tag)
  }
}
