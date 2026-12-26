import { Craft, Wall, type V, PALETTE as C, tone } from '../landmarks/craft.ts'
import { add, area, mul, normal, rot, sub, type P, type Ring } from '../landmarks/plan.ts'

export type Place = {
  id: string
  center: P
  height: number
  angle: number
  rings: Ring[][]
}
export const face = 0xe1e1d9,
  panel = 0xc7c8c2,
  lime = 0xc1af98
export const grey = 0x798583,
  dark = 0x344149,
  roof = 0xb7bab2
export const glass = [0x587482, 0x566775, 0x465e72, 0x7792a0, 0x587785, 0x5b7485, 0x64828f]
export const coal = [0x323c45, 0x405058, 0x4a5d63, 0x3a4950, 0x42545b]
/** Keep the original points but normalise the winding and first vertex.
 * Boolean operations in a GIS export may reverse a ring or rotate its indices. */
export function localRing(place: Place, i = 0): Ring {
  const poly = place.rings[i][0].map(p => sub(p, place.center))
  const e = poly.at(-1)!
  if (e[0] === poly[0][0] && e[1] === poly[0][1]) poly.pop()
  const green = place.id === 'w1165002247'
  if (area(poly) > 0 !== green) poly.reverse()
  function anchor(p: P) {
    if (place.id === 'w539852471') return -p[1]
    if (place.id === 'w539852472') return -p[0]
    if (green) {
      const [x, z] = rot(p, -place.angle)
      return x + z
    }
    return p[1]
  }
  const index = poly.reduce((best, p, k) => (anchor(p) < anchor(poly[best]) ? k : best), 0)
  return [...poly.slice(index), ...poly.slice(0, index)]
}

/** All point coordinates supplied here are relative to the current building centre. */
export class Frame {
  readonly x: P
  readonly z: P
  constructor(
    readonly c: Craft,
    readonly origin: P,
    readonly angle: number,
  ) {
    this.x = rot([1, 0], angle)
    this.z = normal(this.x)
  }
  p(x: number, z: number): P {
    return add(this.origin, add(mul(this.x, x), mul(this.z, z)))
  }
  xyz(x: number, y: number, z: number): V {
    const p = this.p(x, z)
    return [p[0], y, p[1]]
  }
  box(
    x: number,
    z: number,
    w: number,
    d: number,
    y0: number,
    y1: number,
    colour: number,
    finish: 'stone' | 'glass' | 'metal' | 'lamp' = 'metal',
  ) {
    this.c.box(...this.p(x, z), w, d, y0, y1, colour, finish, this.angle)
  }
  wall(x: number, z: number, xx: number, zz: number) {
    return new Wall(this.c, this.p(x, z), this.p(xx, zz))
  }
  outline(pts: Ring): Ring {
    return pts.map(([x, z]) => this.p(x, z))
  }
}

export function coping(c: Craft, ring: Ring, h: number, t = 0.53, colour = face) {
  c.edge(ring, (p, q) => {
    c.trim(p, q, h - 0.01, h + t, -0.2, 0.012, colour, 'stone')
    c.trim(p, q, h + t, h + t + 0.083, -0.27, 0.085, 0x9aa8aa, 'metal')
    if (c.detail) {
      c.trim(q, p, h + 0.02, h + t, 0.01, 0.201, 0xb7b9b4, 'stone')
      c.trim(p, q, h - 0.092, h - 0.022, -0.02, 0.055, 0xa1a6a2, 'metal')
    }
  })
}

/** Low slate podium in the Estuary and Coastal complex. */
export function bandedGround(w: Wall, h: number, phase = 0) {
  const L = w.length,
    c = w.c,
    n = Math.max(2, Math.round(L / 3.25)),
    step = L / n
  w.panel(0, L, 0.02, h, 0.005, 0x7d8382, 'stone', 0.67, 1)
  // Keep a continuous, mostly solid end return under the cantilever.
  for (let i = 0; i < n; i++) {
    const x = step * i,
      a = x + step * 0.205,
      b = x + step * 0.713
    if ((i + phase) % 9 === 1 || step < 1.6) continue
    for (let j = 0; j < 2; j++) {
      const low = 0.46 + (j * (h - 0.38)) / 2,
        top = 0.5 + ((j + 1) * (h - 0.38)) / 2 - 0.61
      w.panel(a, b, low, top, 0.119, glass[(i + j + phase) % 7], 'glass', 0.61, 1.06)
      if (c.detail) {
        w.trim(a, b, low - 0.087, low + 0.04, 0.008, 0.192, C.rail)
        w.trim(a, b, top - 0.715, top - 0.66, 0.056, 0.166, C.strip)
        w.trim(a - 0.087, a + 0.028, low - 0.087, top + 0.07, 0.006, 0.192, C.strip)
        w.trim(b - 0.036, b + 0.062, low - 0.087, top + 0.07, 0.006, 0.192, C.strip)
        w.panel((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, low, top, 0.151, C.silver, 'metal')
      }
    }
    w.panel(a, b, h * 0.5 - 0.06, h * 0.5 + 0.42, 0.108, 0x434c52, 'metal')
  }
  for (let row = 1; row < 17; row++) {
    const y = (h * row) / 17
    if (c.detail) w.panel(0, L, y, y + 0.042, 0.039, 0x4d575a, 'metal')
    if (row % 4 === 0) w.panel(0, L, y - 0.063, y + 0.039, 0.06, 0x525e62, 'stone')
  }
  w.trim(0, L, 0.02, 0.24, 0.024, 0.183, 0x5e6261, 'stone')
}

export function foyer(w: Wall, mid: number, width: number, sign: string, maxDepth = 1.5) {
  const c = w.c,
    a = mid - width * 0.5,
    b = mid + width * 0.5
  const back = 0.163
  w.trim(a - 0.31, b + 0.31, 0.08, 4.76, 0.04, back, dark)
  const count = 6,
    step = width / count
  for (let k = 0; k < count; k++) {
    const u = a + k * step
    w.panel(
      u + 0.051,
      u + step - 0.051,
      0.277,
      3.807,
      back + 0.067,
      k === 0 || k === count - 1 ? 0x657f84 : 0x526b77,
      'glass',
      0.5,
      1.03,
    )
    w.trim(u - 0.053, u + 0.06, 0.29, 3.862, back, back + 0.12, C.silver)
    if (c.detail && k > 0 && k < count - 1) {
      const v = u + (k % 2 ? step - 0.165 : 0.165)
      w.trim(v - 0.027, v + 0.027, 1.137, 1.931, 0.227, 0.347, 0xc5c6be)
    }
  }
  w.trim(b - 0.055, b + 0.062, 0.29, 3.862, back, back + 0.11, C.silver)
  w.trim(a, b, 3.12, 3.207, 0.17, back + 0.09, C.pale)
  w.box(a - 0.58, b + 0.58, 3.79, 3.966, 0.025, maxDepth, C.silver, 'metal')
  w.box(a - 0.48, b + 0.48, 0.02, 0.177, 0.025, maxDepth * 0.849, C.concrete)
  w.box(a - 0.33, b + 0.33, 0.155, 0.267, 0.025, maxDepth * 0.62, 0xc7c2b7)
  if (c.detail)
    for (let j = 0; j <= 5; j++) {
      const q = a + (width * j) / 5
      w.box(q - 0.034, q + 0.034, 3.749, 4.011, 0.26, maxDepth + 0.037, 0x708188, 'metal')
      if (j % 2 === 1) c.cylinder(w.p(q, maxDepth * 0.76), 0.112, 3.689, 3.765, 0xffe5cc, 'lamp', 8)
    }
  if (sign) {
    w.trim(a, b, 4.368, 5.284, 0.112, 0.418, 0x4b595b)
    const l = Math.min(width * 0.92, sign.length * 0.72)
    c.label(w.p(mid - l / 2, 0.481), w.p(mid + l / 2, 0.481), 4.492, 5.148, sign, 0xf0ebda, false, true)
  }
}

/** A roof plant enclosure with a coping, access door and louvred openings. */
export function housing(f: Frame, x: number, z: number, w: number, d: number, y: number, h: number) {
  f.box(x, z, w, d, y, y + h, 0xb7b9b3, 'stone')
  f.box(x, z, w + 0.17, d + 0.16, y + h, y + h + 0.11, 0xc8cdc6, 'stone')
  if (!f.c.detail) return
  for (const k of [-1, 1]) {
    f.box(x + k * (w / 2 - 0.089), z, 0.15, d, y + h + 0.106, y + h + 0.39, 0xb1b5ad)
    f.box(x, z + k * (d / 2 - 0.089), w, 0.15, y + h + 0.106, y + h + 0.39, 0xb1b5ad)
  }
  for (let i = 0; i < 4; i++)
    f.box(
      x + w * 0.198,
      z + d / 2 + 0.041,
      w * 0.431,
      0.067,
      y + 0.68 + i * 0.171,
      y + 0.779 + i * 0.171,
      0x758085,
    )
  f.box(x - w * 0.297, z + d / 2 + 0.061, 1.31, 0.108, y + 0.028, y + Math.min(h - 0.07, 2.03), 0x939c98)
  f.box(x - w * 0.268, z + d / 2 + 0.149, 0.143, 0.063, y + 0.73, y + 0.88, C.strip)
}

/** A grouped row of compact outdoor heat exchanger units. */
export function condensers(
  f: Frame,
  x: number,
  z: number,
  cols: number,
  rows: number,
  y: number,
  step = 2.18,
) {
  const c = f.c,
    w = step * 0.75
  f.box(
    x + (step * (cols - 1)) / 2,
    z + (step * (rows - 1)) / 2,
    step * cols - 0.04,
    step * rows - 0.06,
    y,
    y + 0.19,
    0x7e8a89,
  )
  if (!c.detail) {
    f.box(
      x + (step * (cols - 1)) / 2,
      z + (step * (rows - 1)) / 2,
      step * (cols - 1) + w,
      step * (rows - 1) + w,
      y + 0.189,
      y + 1.49,
      0x75838a,
    )
    const square = (a: number, b: number, r: number) =>
      f.outline([
        [a - r, b - r],
        [a + r, b - r],
        [a + r, b + r],
        [a - r, b + r],
      ])
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const a = x + i * step,
          b = z + j * step
        c.cap(square(a, b, w * 0.491), y + 1.505, 0xc0c5be, 'metal')
        c.cap(square(a, b, w * 0.294), y + 1.57, 0x596765, 'metal')
      }
    return
  }
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const a = x + i * step,
        b = z + j * step
      f.box(a, b, w, w, y + 0.184, y + 1.49, 0xb8c0be)
      for (const s of [-1, 1]) {
        f.box(a, b + s * w * 0.506, w * 0.825, 0.041, y + 0.283, y + 1.388, 0x4b6269)
        f.box(a + s * w * 0.506, b, 0.041, w * 0.825, y + 0.283, y + 1.388, 0x586b74)
      }
      if (c.detail) {
        f.box(a, b, w + 0.066, w + 0.055, y + 1.47, y + 1.57, 0xd5d7d3)
        c.cylinder(f.p(a, b), w * 0.381, y + 1.57, y + 1.601, 0x404e50, 'metal', 9)
        c.cylinder(f.p(a, b), w * 0.089, y + 1.61, y + 1.659, C.silver, 'metal', 7)
        for (const s of [-1, 1])
          f.box(a + s * w * 0.238, b, w * 0.028, w * 0.64, y + 1.611, y + 1.641, 0x849091)
      }
    }
}

/** Architectural silhouette only. Dimensions are chosen from the roof photographs. */
export function swanNeck(f: Frame, x: number, z: number, y: number, scale: number, sign: number) {
  const c = f.c,
    R = 0.9 * scale,
    h = 3.12 * scale,
    r = 0.526 * scale
  const tube = 0xdad6c9,
    base = 0xbfc0b9
  const count = c.detail ? 12 : 6
  c.cylinder(f.p(x, z), r * 1.68, y, y + 0.35 * scale, 0x9fa6a2, 'metal', count)
  c.cylinder(f.p(x, z), r * 1.42, y + 0.35 * scale, y + 2.66 * scale, base, 'metal', count)
  c.cylinder(f.p(x, z), r * 1.13, y + 2.65 * scale, y + h + 0.02, tube, 'metal', count)
  if (c.detail) {
    c.cylinder(f.p(x, z), r * 1.442, y + 2.5 * scale, y + 2.62 * scale, 0xe2dfd5, 'metal', count)
    const arc = (i: number, j: number): V => {
      const theta = (i * Math.PI) / 10,
        alpha = (j * Math.PI * 2) / 9
      const q = R + r * Math.sin(alpha)
      return f.xyz(
        x + sign * (R - q * Math.cos(theta)),
        y + h + q * Math.sin(theta),
        z + r * Math.cos(alpha),
      )
    }
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 9; j++) {
        const points = [arc(i, j), arc(i, j + 1), arc(i + 1, j + 1), arc(i + 1, j)]
        const e = ((j + 0.5) * 2 * Math.PI) / 9,
          t = ((i + 0.5) * Math.PI) / 10
        const dir = rot([-sign * Math.sin(e) * Math.cos(t), Math.cos(e)], f.angle)
        c.face(points, tone(tube, 1 + 0.013 * Math.cos(j * 0.93)), 'metal', [
          dir[0],
          Math.sin(e) * Math.sin(t),
          dir[1],
        ])
      }
  } else {
    f.box(x + sign * R, z, 2 * R + 1.57 * r, 1.56 * r, y + h, y + h + R + 0.61 * r, tube)
  }
  const xx = x + sign * R * 2
  c.cylinder(f.p(xx, z), r * 0.993, y + 1.16 * scale, y + h + 0.04, tube, 'metal', count)
  c.cylinder(f.p(xx, z), r * 1.088, y + 1.12 * scale, y + 1.32 * scale, 0x9d9e9b, 'metal', count)
  if (!c.detail) return
  f.box(xx, z, r * 1.23, r * 1.24, y + 0.026, y + 1.139 * scale, 0xbdbeb8)
}
