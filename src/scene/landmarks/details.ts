/** Shared construction details. Finishes and spacing are metric. */
import { Craft, Wall, PALETTE as C, tone, v3 } from './craft.ts'
import type { Finish } from './craft.ts'
import { dir, mix, mul, normal, plus, span } from './plan.ts'
import type { P, Ring } from './plan.ts'

export function seams(
  w: Wall,
  y0: number,
  y1: number,
  depth: number,
  color: number,
  pitchX = 1.56,
  pitchY = 0.96,
  thickness = 0.017,
) {
  if (!w.c.detail || w.length < 0.8) return
  const count = Math.max(1, Math.round(w.length / pitchX))
  for (let i = 1; i < count; i++) {
    const x = (i * w.length) / count
    w.panel(x, x + thickness, y0, y1, depth, color)
  }
  for (let y = y0 + pitchY; y < y1 - thickness; y += pitchY) {
    w.panel(0, w.length, y, y + thickness, depth + 0.003, color)
  }
}

export interface CurtainOptions {
  glass?: number
  frame?: number
  ledge?: number
  spandrel?: number
  delta?: number
  bay?: number
  count?: number
  z?: number
  accent?: number
  noRibs?: boolean
  glazing?: boolean
}

/** Subdivided curtain wall including a lower spandrel and recessed operable lights. */
export function curtain(w: Wall, y0: number, y1: number, floors: number, opts: CurtainOptions = {}) {
  const c = w.c
  const bay = opts.bay ?? 3.6,
    frame = opts.frame ?? C.strip
  const glass = opts.glass ?? C.glass,
    lower = opts.spandrel ?? tone(glass, 0.81)
  const z = opts.z ?? 0.021
  const count = opts.count ?? Math.max(1, Math.round(w.length / bay))
  const dx = w.length / count,
    dy = (y1 - y0) / floors
  if (count < 1 || dx < 0.15 || dy < 0.3) return
  if (!c.detail) {
    for (let i = 0; i < floors; ++i) {
      const y = y0 + i * dy
      w.panel(0, w.length, y, y + dy * 0.31, z, lower, 'metal')
      w.panel(0, w.length, y + dy * 0.31, y + dy, z, glass, 'glass', 0.74, 1.14)
      w.panel(0, w.length, y + dy - 0.1, y + dy, z + 0.016, frame, 'metal')
    }
    for (let i = 0; i <= count; ++i) {
      const u = dx * i
      w.panel(
        Math.max(0, u - 0.06),
        Math.min(w.length, u + 0.06),
        y0,
        y1,
        z + 0.032,
        opts.accent ?? frame,
        'metal',
      )
    }
    return
  }
  const s = opts.delta ?? 0.06
  for (let j = 0; j < floors; ++j) {
    const y = y0 + j * dy
    w.panel(0, w.length, y, y + dy * 0.25, z, lower, 'metal', 0.78, 1)
    for (let i = 0; i < count; ++i) {
      const value = (i * 11 + j * 17 + Math.floor(w.a[0] * 2 + 800)) % 13
      const tint = tone(glass, 0.935 + (value % 7) * 0.018 + j * 0.01)
      const mat: Finish = opts.glazing || value < 9 ? 'glass' : 'metal'
      const x = dx * i
      w.panel(x, x + dx, y + dy * 0.25, y + dy, z, tint, mat, 0.83, 1.12)
      if (dx > 1.95) {
        w.panel(
          x + dx * 0.5 - 0.025,
          x + dx * 0.5 + 0.025,
          y + dy * 0.25,
          y + dy,
          z + 0.024,
          frame,
          'metal',
        )
        if (dx > 3.1 && value % 3 === 0) {
          w.panel(
            x + 0.055,
            x + dx * 0.5 - 0.04,
            y + dy * 0.25,
            y + dy * 0.52,
            z + 0.027,
            tone(tint, 0.82),
            'metal',
          )
        }
      }
    }
    for (const f of [0.12, 0.25, 0.52, 0.765, 1]) {
      w.panel(0, w.length, y + dy * f - s, y + dy * f, z + 0.042, frame, 'metal')
    }
    if (opts.ledge) w.trim(0, w.length, y + 0.01, y + 0.13, z - 0.02, z + opts.ledge, opts.accent ?? frame)
  }
  for (let i = 0; i <= count; ++i) {
    const u = dx * i
    w.panel(Math.max(0, u - s), Math.min(w.length, u + s), y0, y1, z + 0.063, frame, 'metal')
    if (!opts.noRibs && (i < count || count > 1)) {
      w.trim(u - 0.049, u + 0.049, y0, y1, z + 0.035, z + 0.19, opts.accent ?? C.silver)
    }
  }
}

export function roofCoping(
  c: Craft,
  plan: Ring,
  y: number,
  height: number,
  width: number,
  finish: number,
  wall = C.concrete,
  inward = false,
) {
  c.edge(
    plan,
    (a, b) => {
      if (span(a, b) < 0.01) return
      const w = new Wall(c, a, b)
      // A full upper return reads well from overhead. Leave the lower cap off at large distances.
      if (height > 0.035) {
        if (c.detail) w.box(0, w.length, y - 0.03, y + height, -width, 0.015, wall)
        else w.panel(0, w.length, y - 0.01, y + height, 0.01, wall)
      }
      if (c.detail)
        w.box(
          -0.035,
          w.length + 0.035,
          y + height,
          y + height + 0.075,
          -width - 0.035,
          0.065,
          finish,
          'metal',
        )
      else
        c.face(
          [
            v3(w.p(0, 0.055), y + height + 0.04),
            v3(w.p(w.length, 0.055), y + height + 0.04),
            v3(w.p(w.length, -width - 0.03), y + height + 0.04),
            v3(w.p(0, -width - 0.03), y + height + 0.04),
          ],
          finish,
          'metal',
          [0, 1, 0],
        )
    },
    inward,
  )
}

export function handrail(
  c: Craft,
  a: P,
  b: P,
  lo: number,
  hi: number,
  h = 1.0,
  spacing = 2.2,
  col = C.rail,
  rails = 3,
  skipFirstPost = false,
) {
  const n = Math.max(1, Math.round(span(a, b) / spacing))
  if (c.detail) {
    for (let i = skipFirstPost ? 1 : 0; i <= n; i++) {
      const foot = mix(a, b, i / n),
        y = lo + ((hi - lo) * i) / n
      c.box(...foot, 0.09, 0.09, y - 0.085, y + h, col, 'metal', 0, false)
    }
    for (let i = 1; i < rails; i++) {
      const y = (h * i) / rails
      c.beam(v3(a, lo + y), v3(b, hi + y), 0.035, 0.035, tone(col, 1.13))
    }
  }
  c.beam(v3(a, lo + h), v3(b, hi + h), 0.085, 0.067, C.silver, 'metal', c.detail)
}

export function stair(
  w: Wall,
  y0: number,
  y1: number,
  run: number,
  steps: number,
  color = C.concrete,
  dividers: number[] = [],
  landing = 0,
  rails = true,
) {
  const c = w.c,
    total = y1 - y0,
    length = w.length,
    t = total / steps
  const step = (run - landing) / steps
  const half = Math.floor(steps / 2)
  function d(i: number) {
    return (steps - i) * step + (i < half ? landing : 0)
  }
  if (c.detail) {
    for (let i = 0; i < steps; ++i) {
      const y = y0 + i * t
      w.panel(0, length, y, y + t, d(i), tone(color, 0.84), 'stone', 0.75, 1)
      c.face(
        [
          v3(w.p(0, d(i)), y + t),
          v3(w.p(length, d(i)), y + t),
          v3(w.p(length, d(i + 1)), y + t),
          v3(w.p(0, d(i + 1)), y + t),
        ],
        color,
        'stone',
        [0, 1, 0],
      )
      c.panel(w.p(0, d(i + 1)), w.p(0, d(i)), y0, y + t, color)
      c.panel(w.p(length, d(i)), w.p(length, d(i + 1)), y0, y + t, color)
    }
  } else {
    c.face(
      [v3(w.p(0, run), y0 + 0.045), v3(w.p(length, run), y0 + 0.045), v3(w.p(length), y1), v3(w.p(0), y1)],
      color,
      'stone',
      [0, 1, 0],
    )
    c.face([v3(w.p(0), y0), v3(w.p(0, run), y0), v3(w.p(0), y1)], color, 'stone', v3(mul(w.d, -1), 0))
    c.face([v3(w.p(length), y0), v3(w.p(length), y1), v3(w.p(length, run), y0)], color, 'stone', v3(w.d, 0))
  }
  if (!rails) return
  for (const x of dividers) {
    if (landing > 0) {
      handrail(c, w.p(x, run), w.p(x, d(half) + landing), y0 + t * 0.5, y0 + half * t)
      handrail(
        c,
        w.p(x, d(half) + landing),
        w.p(x, d(half)),
        y0 + half * t,
        y0 + half * t,
        1,
        2.2,
        C.rail,
        3,
        true,
      )
      handrail(c, w.p(x, d(half)), w.p(x), y0 + half * t, y1, 1, 2.2, C.rail, 3, true)
    } else handrail(c, w.p(x, run), w.p(x), y0 + t * 0.5, y1)
  }
}

export function entryDoors(
  w: Wall,
  x: number,
  b: number,
  y: number,
  h: number,
  z: number,
  leaves = 4,
  frame = C.silver,
) {
  const a = x - b / 2,
    dx = b / leaves
  w.panel(a, a + b, y, y + h, z, C.door, 'glass', 0.77, 1.1)
  w.trim(a - 0.06, a + b + 0.06, y + h - 0.13, y + h + 0.08, z, z + 0.1, frame)
  w.panel(a, a + b, y, y + 0.17, z + 0.025, C.rail, 'metal')
  w.panel(a, a + b, y + 1.15, y + 1.28, z + 0.035, 0x67899b, 'metal')
  for (let i = 0; i <= leaves; i++) {
    const u = a + dx * i
    w.trim(u - 0.038, u + 0.038, y, y + h - 0.03, z, z + 0.075, frame)
    if (w.c.detail && i < leaves) {
      const p = u + dx * (i % 2 === 0 ? 0.86 : 0.14)
      w.trim(p - 0.017, p + 0.017, y + 0.68, y + 1.6, z + 0.016, z + 0.14, C.pale)
    }
  }
}

export function vent(
  c: Craft,
  p: P,
  y: number,
  w: number,
  d: number,
  h: number,
  angle = 0,
  color = C.silver,
) {
  c.box(...p, w, d, y, y + h, color, 'metal', angle)
  if (!c.detail) return
  c.box(...p, w + 0.09, d + 0.09, y + h - 0.08, y + h + 0.04, C.pale, 'metal', angle)
  const dx = dir(angle),
    dz = normal(dx)
  const mid = plus(p, dz, d / 2)
  const wall = new Wall(c, plus(mid, dx, -w * 0.45), plus(mid, dx, w * 0.45))
  wall.panel(0, wall.length, y + 0.13, y + h - 0.16, 0.015, C.strip, 'metal')
  for (let i = 0.22; i < h - 0.12; i += 0.16) {
    wall.panel(0, wall.length, y + i, y + i + 0.044, 0.042, C.silver, 'metal')
  }
}

/** Flat service roof. Coping, fall joints, ventilators are separate from the massing. */
export function plantRoom(
  c: Craft,
  center: P,
  width: number,
  depth: number,
  y: number,
  h: number,
  angle: number,
  color = C.concrete,
) {
  c.box(...center, width, depth, y - 0.01, y + h, color, 'stone', angle)
  c.box(...center, width + 0.24, depth + 0.24, y + h, y + h + 0.15, C.roof, 'metal', angle)
  if (!c.detail) return
  const tangent = dir(angle),
    n = normal(tangent)
  const front = plus(center, n, depth / 2)
  const w = new Wall(c, plus(front, tangent, -width / 2), plus(front, tangent, width / 2))
  const count = Math.max(1, Math.floor(width / 2.2))
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * width) / count
    w.panel(x - 0.73, x + 0.73, y + h * 0.27, y + h * 0.76, 0.014, C.strip, 'metal')
    for (let k = 1; k < 6; ++k)
      w.panel(
        x - 0.73,
        x + 0.73,
        y + h * (0.27 + 0.08 * k),
        y + h * (0.27 + 0.08 * k) + 0.032,
        0.037,
        C.rail,
        'metal',
      )
  }
}
