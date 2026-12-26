import { Craft, tone, type V } from '../landmarks/craft.ts'
import { add, mix, rect, rot, type P, type Ring } from '../landmarks/plan.ts'
import { getAdministrationParking, inPark, parkingSpaces, TOWER, type Space } from './plan'

const ink = 0xe7e6db
const metal = 0x8e989c
const trim = 0x323a3d
const panels = [0xe4e3dc, 0x64747b, 0x373d44, 0xc7cfcd, 0x687b8f, 0xd8d7ce, 0x5a6467, 0xc1c4bc, 0x8d4d46]
const asphalt = 0x6d7373

function paint(c: Craft, a: P, b: P, width: number, col = ink, top = 0.125) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = width / (Math.hypot(dx, dz) * 2)
  const k = (p: P, side: number): V => [p[0] - dz * side * t, top, p[1] + dx * side * t]
  c.face([k(a, -1), k(a, 1), k(b, 1), k(b, -1)], col, 'stone', [0, 1, 0])
}

function vehicle(c: Craft, s: Space) {
  const yaw = s.yaw + (s.id % 3 === 0 ? Math.PI : 0)
  const [co, si] = [Math.cos(yaw), Math.sin(yaw)]
  const p = (x: number, z: number): P => [s.p[0] + x * co - z * si, s.p[1] + x * si + z * co]
  const point = (x: number, h: number, z: number): V => [
    s.p[0] + x * co - z * si,
    h,
    s.p[1] + x * si + z * co,
  ]
  const facing = (x: number, z: number): V => [co * x - si * z, 0, si * x + co * z]
  const color = panels[(s.id * 7 + Math.floor(s.id / 4)) % panels.length]
  const sedan = s.model === 1,
    roof = sedan ? 1.51 : s.model === 2 ? 1.65 : 1.73
  const body = sedan ? 1.035 : 1.121
  const rear = sedan ? -1.27 : -1.55
  const box = (x: number, z: number, w: number, d: number, h0: number, h1: number, col: number) => {
    const [a, b] = p(x, z)
    c.box(a, b, w, d, h0, h1, col, 'metal', yaw)
  }
  // Shadow under the chassis and a lower strip in the rocker panel.
  c.cap(
    rect(-2.08, -0.84, 2.13, 0.84).map(([x, z]) => p(x, z)),
    0.136,
    0x343d3b,
  )
  const rim: Ring = [
    [-2.24, -0.67],
    [-2.05, -0.895],
    [1.86, -0.895],
    [2.22, -0.62],
    [2.22, 0.62],
    [1.86, 0.895],
    [-2.05, 0.895],
    [-2.24, 0.67],
  ]
  c.solid(
    rim.map(([x, z]) => p(x, z)),
    0.32,
    body - 0.11,
    tone(color, 0.92),
    'metal',
    color,
  )
  const profile = [
    [-2.24, 0.67, body - 0.11],
    [-1.87, 0.87, body],
    [rear, 0.68, roof - 0.08],
    [rear + 0.38, 0.7, roof],
    [0.38, 0.71, roof],
    [1.14, 0.86, body],
    [1.91, 0.83, body - 0.04],
    [2.22, 0.62, body - 0.11],
  ]
  const tint = 0x435762
  function at(i: number, d: number): V {
    const [x, z, h] = profile[i]
    return point(x, h, d * z)
  }
  for (let j = 0; j < profile.length - 1; j++) {
    const window = j === 1 || j === 4
    const mid = (profile[j][0] + profile[j + 1][0]) * 0.5
    c.face([at(j, -1), at(j, 1), at(j + 1, 1), at(j + 1, -1)], window ? tint : color, 'metal', [
      mid * 0.15 * co,
      1,
      mid * 0.15 * si,
    ])
    for (const d of [-1, 1]) {
      const v = (k: number) => point(profile[k][0], body - 0.11, d * profile[k][1])
      c.face(
        [v(j), v(j + 1), at(j + 1, d), at(j, d)],
        j >= 1 && j <= 4 ? tint : color,
        'metal',
        facing(0, d),
      )
      if (c.detail && j >= 1 && j <= 4) {
        c.beam(at(j, d), at(j + 1, d), 0.044, 0.034, color, 'metal')
        if (j === 3)
          c.beam(
            point(-0.29, body - 0.06, d * 0.86),
            point(-0.29, roof, d * 0.71),
            0.078,
            0.046,
            trim,
            'metal',
          )
      }
    }
  }
  for (const d of [-1, 1]) {
    box(d * 2.224, 0, 0.055, 1.04, 0.403, 0.534, trim)
    if (c.detail) {
      box(-0.02, 0.897 * d, 2.23, 0.035, 0.341, 0.391, trim)
      box(-0.035, 0.902 * d, 1.95, 0.018, 0.934, 0.959, trim)
      box(d * 2.228, 0, 0.041, 1.24, 0.507, 0.534, metal)
    }
    box(2.17, 0.503 * d, 0.116, 0.261, 0.636, 0.812, 0xd5d6bb)
    box(-2.19, 0.485 * d, 0.124, 0.31, 0.673, 0.818, 0x934e47)
    if (c.detail) {
      box(d * 2.248, 0, 0.013, 0.39, 0.584, 0.711, 0x405c77)
      for (const side of [-1, 1])
        box(d * 2.193, side * 0.473, 0.077, 0.2, 0.728, 0.764, d === 1 ? 0xdedbcd : 0xb05449)
      box(0.841, 0.929 * d, 0.205, 0.143, body - 0.021, body + 0.09, color)
      box(-0.023, 0.897 * d, 0.021, 0.011, 0.396, body - 0.074, trim)
      for (const k of [-1, 1]) box(k * 0.746, 0.901 * d, 0.158, 0.023, 0.815, 0.842, metal)
    }
  }
  for (const x of [-1.37, 1.42])
    for (const d of [-1, 1]) {
      const n = c.detail ? 12 : 6,
        cy = 0.409
      const v = (k: number, z: number, r: number) =>
        point(x + r * Math.cos((k * 2 * Math.PI) / n), cy + r * Math.sin((k * 2 * Math.PI) / n), d * z)
      for (let i = 0; i < n; i++) {
        const aa = v(i, 0.917, 0.312),
          bb = v(i + 1, 0.917, 0.312)
        c.face([aa, bb, point(x, cy, d * 0.917)], 0x2f3336, 'metal', facing(0, d))
        c.face([aa, v(i, 0.667, 0.312), v(i + 1, 0.667, 0.312), bb], 0x2e3031, 'metal', [
          co * Math.cos(((i + 0.5) * 2 * Math.PI) / n),
          Math.sin(((i + 0.5) * 2 * Math.PI) / n),
          si * Math.cos(((i + 0.5) * 2 * Math.PI) / n),
        ])
        if (c.detail)
          c.face(
            [v(i, 0.92, 0.185), v(i + 1, 0.92, 0.185), point(x, cy, d * 0.92)],
            i % 2 ? 0x7a8081 : 0xa9abad,
            'metal',
            facing(0, d),
          )
      }
    }
}

function slot(c: Craft, s: Space) {
  const w = 1.194,
    x = 2.574
  const p = (a: number, z: number): P => add(s.p, rot([a, z], s.yaw))
  for (const d of [-1, 1]) {
    paint(c, p(-x, w * d), p(x, w * d), 0.075)
    paint(c, p(x * d, -w), p(x * d, w), 0.075)
  }
  if (s.accessible) {
    c.cap(
      rect(-1, -0.92, 1, 0.92).map(([a, z]) => p(a, z)),
      0.124,
      0x456d83,
    )
    for (let i = 0; i < 17; i++) {
      const q = (k: number) => p(-0.192 + 0.424 * Math.cos(k * 0.32), 0.127 + 0.424 * Math.sin(k * 0.32))
      paint(c, q(i), q(i + 1), 0.086, ink, 0.149)
    }
    c.cylinder(p(0.3, -0.54), 0.132, 0.138, 0.15, ink, 'stone', 10)
    paint(c, p(0.21, -0.341), p(0.08, 0.07), 0.1, ink, 0.148)
    paint(c, p(0.08, 0.07), p(0.516, 0.07), 0.1, ink, 0.148)
    paint(c, p(0.516, 0.07), p(0.62, 0.43), 0.1, ink, 0.148)
  }
  if (c.detail && s.id <= 76) {
    const d =
      s.id <= 6 ||
      (s.id >= 12 && s.id <= 16) ||
      (s.id >= 23 && s.id <= 29) ||
      (s.id >= 39 && s.id <= 49) ||
      (s.id >= 60 && s.id <= 69)
        ? -1
        : 1
    for (const j of [-1, 1]) {
      const [x, z] = p(d * 2.087, j * 0.669)
      c.box(x, z, 0.143, 0.402, 0.124, 0.214, 0x3c4241, 'metal', s.yaw)
      c.box(x, z, 0.124, 0.176, 0.215, 0.222, 0xe3b750, 'metal', s.yaw)
    }
  }
  if (s.model) vehicle(c, s)
}

export function parking(c: Craft) {
  const boundary = getAdministrationParking({ center: TOWER, height: 0, rings: [] }) as Ring
  c.solid(boundary, -0.03, 0.098, 0x858883, 'stone', asphalt, false)
  // Short transitions to the existing ring road at the four mouths.
  for (const [x, z] of [
    [145.6, 591.3],
    [161.8, 586],
    [175.2, 574.9],
    [184.4, 561],
  ]) {
    const toCenter: P = [140.47 - x, 543.89 - z]
    const factor = 2.16 / Math.hypot(...toCenter)
    const a: P = [x + toCenter[0] * factor, z + toCenter[1] * factor]
    const b: P = [x - toCenter[0] * factor, z - toCenter[1] * factor]
    c.line(a, b, 0.012, 0.109, 4.91, asphalt, 'stone')
  }
  for (let j = 0; j < 6; j++) {
    const a = boundary[j],
      b = boundary[j + 1]
    c.line(a, b, 0.018, 0.24, 0.19, 0xb4b7ab, 'stone')
    if (c.detail) {
      const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)
      for (let k = 0; k < n; k++)
        c.line(
          mix(a, b, k / n),
          mix(a, b, (k + 0.956) / n),
          0.237,
          0.259,
          0.195,
          k % 2 ? 0xb3afa4 : 0xbdbbb1,
          'stone',
        )
    }
  }
  for (const s of parkingSpaces()) slot(c, s)
  if (c.detail) {
    for (const [u, v, depth] of [
      [9.84, -3.27, 9.1],
      [26.28, -3.25, 9.12],
      [43.2, -3.25, 12.54],
      [60.96, -3.12, 17.76],
      [77.57, -3.12, 16.9],
    ]) {
      for (let z = 0; z < depth; z += 2) {
        paint(c, inPark(u + 0.094 * z, v - z), inPark(u + 0.094 * (z + 1), v - z - 1), 0.082, 0xdac797)
      }
      for (const sign of [-1, 1]) {
        const x = u + sign * 1.26 + 0.49,
          z = v - 4.67
        const tip = inPark(x, z - sign * 0.98)
        paint(c, inPark(x, z + sign * 0.73), tip, 0.108)
        for (const side of [-1, 1]) paint(c, inPark(x + 0.34 * side, z - sign * 0.36), tip, 0.13)
      }
    }
    for (let k = 0; k < 10; k++)
      paint(c, inPark(64.75 + k * 0.49, -24.08), inPark(65.03 + k * 0.49, -23.33), 0.12)
  }
}
