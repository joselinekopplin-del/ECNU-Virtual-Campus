/**
 * Dongchuan Road entrance. Central rose stone tablet and six circular insets
 * follow the ECNU south-gate photograph. Outer side wings are mapped estimates.
 */
import { Craft, PALETTE as C, Wall, tone, v3 } from './craft.ts'
import type { V } from './craft.ts'
import { WEST_SIDES, circle, dir, plus, southWing, sub, unit } from './plan.ts'
import type { P } from './plan.ts'
import { curtain, seams } from './details.ts'

const STONE = 0xd2b2a9
const GRANITE = 0x2e383f
const TAU = 2 * Math.PI

/** Circular dark inlay set in a stepped metal surround. */
function roundel(c: Craft, x: number, y: number, z: number) {
  const n = c.detail ? 28 : 12
  const v = (a: number, r: number, back: number): V => [x + Math.cos(a) * r, y + Math.sin(a) * r, z + back]
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n,
      b = (TAU * (i + 1)) / n
    c.face([[x, y, z + 0.018], v(a, 0.238, 0.018), v(b, 0.238, 0.018)], 0x293944, 'metal')
    c.face(
      [v(a, 0.267, 0.064), v(b, 0.267, 0.064), v(b, 0.235, 0.064), v(a, 0.235, 0.064)],
      C.rail,
      'metal',
    )
    c.face(
      [v(a, 0.235, 0.064), v(b, 0.235, 0.064), v(b, 0.235, 0.016), v(a, 0.235, 0.016)],
      C.strip,
      'metal',
    )
    c.face(
      [v(a, 0.288, 0.01), v(b, 0.288, 0.01), v(b, 0.266, 0.064), v(a, 0.266, 0.064)],
      0xa79385,
      'metal',
    )
    if (c.detail && !(i % 2)) {
      const X = x + Math.cos(a) * 0.19,
        Y = y + Math.sin(a) * 0.19
      c.panel([X - 0.008, z + 0.023], [X + 0.008, z + 0.023], Y - 0.008, Y + 0.008, C.rail, 'metal')
    }
  }
}

/** Two rows of ground-cover with a dense band of red blooms in front of the sign. */
function flowers(c: Craft) {
  c.box(0, 0.809, 28.6, 0.934, 0.015, 0.155, 0xb5afa5)
  c.box(0, 0.802, 28.43, 0.83, 0.153, 0.19, 0x554534)
  c.box(0, 0.813, 28.18, 0.77, 0.19, 0.276, 0x425632)
  if (!c.detail) {
    c.box(0, 0.84, 28.14, 0.72, 0.26, 0.39, 0xa12742)
    return
  }
  const shades = [0xa51d40, 0xb8253d, 0xb9354e, 0xce4050, 0x92203c]
  for (let i = 0; i < 142; i++) {
    const x = -13.9 + i * 0.197
    for (let j = 0; j < 3; j++) {
      const a = i * 0.743 + j * 0.817
      const h = 0.374 + 0.036 * Math.sin(a * 4) + (j === 1 ? 0.049 : 0)
      const center: P = [x + 0.061 * Math.sin(a), 0.594 + j * 0.234 + 0.042 * Math.cos(a * 3.61)]
      const col = shades[(i * 3 + j * 13) % shades.length]
      const ring = circle(center, 0.158, 5)
      for (let k = 0; k < 5; ++k) {
        const p = ring[k],
          q = ring[(k + 1) % ring.length]
        const y0 = 0.25 + Math.sin(i * 1.1 + k * 1.4) * 0.025
        c.face([v3(p, y0), v3(q, y0), v3(center, h)], tone(col, 1 + (k - 2) * 0.075), 'stone', [0, 1, 0])
      }
      const side = plus(center, dir(a), 0.103),
        other = plus(center, dir(a + 1.14), 0.107)
      c.face(
        [v3(side, h - 0.062), v3(other, h - 0.069), v3(center, h + 0.017)],
        tone(col, 1.32),
        'stone',
        [0, 1, 0],
      )
    }
  }
}

function foldedGate(c: Craft, x: number, z: number) {
  const wall = new Wall(c, [x - 0.67, z], [x + 0.67, z])
  for (const side of [-1, 1]) {
    wall.box(0, 1.34, 0.164, 0.224, side * 0.17 - 0.03, side * 0.17 + 0.03, C.rail, 'metal')
    wall.box(0, 1.34, 1.086, 1.135, side * 0.17 - 0.03, side * 0.17 + 0.03, C.silver, 'metal')
    if (c.detail) {
      for (let i = 0; i < 6; ++i) {
        const u = i * 0.223
        wall.box(u, u + 0.025, 0.13, 1.24, side * 0.17 - 0.024, side * 0.17 + 0.024, C.silver, 'metal')
        const a = wall.p(u, side * 0.19),
          b = wall.p(u + 0.22, side * 0.19)
        c.beam(v3(a, 0.24), v3(b, 1.07), 0.029, 0.035, C.rail)
        c.beam(v3(a, 1.07), v3(b, 0.24), 0.029, 0.035, C.pale)
      }
    }
  }
  wall.box(1.25, 1.38, 0.055, 1.33, -0.25, 0.25, C.rail, 'metal')
}

function tablet(c: Craft) {
  c.box(0, -0.025, 32.8, 0.9, -0.17, 1.494, GRANITE, 'stone')
  c.box(0, 0.027, 24.61, 0.96, -0.02, 1.525, STONE, 'stone')
  const face = new Wall(c, [-12.305, 0.507], [12.305, 0.507])
  seams(face, 0.18, 1.515, 0.005, 0xb4968e, 1.157, 0.43, 0.0075)
  face.label(4.03, 20.58, 0.429, 1.248, 0.073, '华东师范大学', 0xe7bd7d, true, true)
  for (const side of WEST_SIDES) {
    const corner = side * 8.972
    c.box(corner, 0.494, 0.05, 0.04, 0.025, 1.521, 0xa68d81)
    for (let i = 0; i < 3; i++) {
      roundel(c, side * (9.541 + i * 1.082), 0.833, 0.517)
    }
    const wing = new Wall(c, [side === 1 ? 12.31 : -16.4, 0.426], [side === 1 ? 16.4 : -12.31, 0.426])
    for (let j = 1; j < 5; j++) {
      const y = 0.1 + j * 0.265
      wing.trim(0, wing.length, y - 0.009, y + 0.013, 0.008, 0.04, 0x6e777b)
    }
    if (side > 0) {
      wing.label(2.17, 3.81, 0.99, 1.198, 0.075, '东川路500号', 0xe4d9b9)
      wing.trim(3.14, 3.51, 1.271, 1.433, 0.008, 0.054, 0x296064)
      wing.label(3.17, 3.48, 1.283, 1.423, 0.079, '500', 0xc8d9d5)
    }
    foldedGate(c, side * 16.95, -0.025)
    const x = 12.81 * side
    c.cylinder([x, -0.46], 0.044, 0.13, 6.84, C.silver, 'metal', 8)
    c.beam([x, 6.82, -0.46], [x + side * 1.15, 7.06, -0.43], 0.064, 0.066, C.silver)
    c.box(x + side * 1.082, -0.427, 0.38, 0.14, 6.974, 7.053, C.pale, 'lamp')
  }
  flowers(c)
}

/** Outboard gatehouses and splayed returns track the official plan. */
function flank(c: Craft, sign: number) {
  const [p, q] = southWing(sign)
  const axis = unit(sub(q, p))
  const n = c.detail ? 44 : 20
  const radius = 5.12
  const ring = circle(p, radius, n)
  c.cylinder(p, radius, -0.14, 0.49, C.concrete, 'stone', n)
  c.cylinder(p, radius - 0.07, 0.46, 7.33, 0xbab7ab, 'stone', n)
  c.edge(ring, (a, b, i) => {
    const w = new Wall(c, a, b)
    const k = Math.cos(((i + 0.5) * TAU) / n)
    const windowBay = k * sign < 0.272
    if (windowBay) {
      curtain(w, 0.69, 3.19, 1, { count: 1, glass: 0x61747a, noRibs: true, z: 0.004, frame: C.rail })
      w.panel(0, w.length, 3.2, 3.87, 0.03, 0xd8d3c8)
    } else {
      w.panel(0, w.length, 0.48, 3.87, 0.01, 0xd1cbc0)
    }
    if (k * sign < 0.78) {
      curtain(w, 4.04, 6.53, 1, { count: 1, glass: 0x657e87, noRibs: true, z: 0.013, frame: 0x48565b })
    } else w.panel(0, w.length, 4.04, 6.53, 0.007, 0xd1cbc0)
    w.panel(0, w.length, 6.53, 7.4, 0.016, 0xded9cc)
    if (c.detail && i % 4 === 0) w.trim(-0.065, 0.065, 0.51, 7.28, 0.021, 0.114, C.pale)
  })
  for (const [y, r, h] of [
    [3.79, 5.31, 0.24],
    [7.36, 5.39, 0.29],
  ])
    c.cylinder(p, r, y, y + h, C.pale, 'metal', n)
  c.cylinder(p, 4.92, 7.65, 7.97, C.gravel, 'metal', n)
  c.cylinder(p, 3.87, 7.96, 8.08, C.slate, 'metal', n)
  if (c.detail) {
    const rail = circle(p, 4.71, 28)
    for (let j = 0; j < rail.length; ++j) {
      const a = rail[j],
        b = rail[(j + 1) % rail.length]
      c.line(a, b, 8.31, 8.355, 0.048, C.rail, 'metal', false)
      if (j % 2 === 0) c.box(...a, 0.05, 0.05, 7.96, 8.31, C.rail, 'metal', 0, false)
    }
  }
  const a = plus(p, axis, 4.74)
  const wall = sign === 1 ? new Wall(c, a, q) : new Wall(c, q, a)
  const L = wall.length
  wall.box(0, L, -0.08, 0.4, -1.23, 1.23, C.concrete)
  wall.box(0, L, 3.17, 4.39, -1.23, 1.23, 0xd4cfc4)
  wall.box(-0.062, L + 0.062, 4.39, 4.51, -1.29, 1.29, C.pale, 'metal')
  const end = (u: number) =>
    wall.box(Math.max(0, u - 0.49), Math.min(L, u + 0.49), 0.31, 3.21, -1.228, 1.228, C.lime)
  for (let i = 0; i <= 5; ++i) end((L * i) / 5)
  for (let i = 0; i < 5; i++) {
    const start = (L * i) / 5 + 0.45,
      stop = (L * (i + 1)) / 5 - 0.45
    wall.box(start, stop, 0.39, 0.85, -0.36, 0.36, C.stone)
    wall.box(start, stop, 2.94, 3.17, -0.312, 0.312, C.stone)
    if (c.detail) {
      for (let j = 0; j < 9; j++) {
        const u = start + ((stop - start) * (j + 0.5)) / 9
        wall.box(u - 0.018, u + 0.018, 0.85, 2.95, -0.045, 0.045, 0x505856, 'metal')
      }
    } else wall.box(start, stop, 0.85, 2.95, -0.02, 0.02, 0x69736e, 'metal')
  }
}

export function buildSouthgate(c: Craft) {
  tablet(c)
  for (const side of WEST_SIDES) flank(c, side)
}
