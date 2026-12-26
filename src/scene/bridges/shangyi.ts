import { BASE, POND, clamp, type XYZ } from './alignment'
import { Bridge } from './fabric'

const oldStone = 0xa6a59f
const lintel = 0xa99a83
const coping = 0xaaa9a3
const course = [0xb2b0a7, 0xb2ada1, 0xafada6, 0xb1afa8, 0xb6b1a8]
const pick = (index: number) => course[Math.abs(index) % course.length]

function slope(b: Bridge, s: number): number {
  const { left, right, tread } = b.line.arch
  return BASE + b.line.rise * clamp(Math.min(s - left, right - s) / (tread * 12), 0, 1)
}

/** Intrados, two spandrel walls, separate voussoirs and arch ribs. Clear span 4.40 m. */
function arch(b: Bridge): void {
  const { center: c, left, right, halfTop } = b.line.arch
  const half = b.line.half - 0.04
  const inside = 2.2,
    outside = inside + 0.241
  const spring = POND - 0.026
  const n = b.detail ? 36 : 18
  const point = (i: number, radius: number, z: number): XYZ => {
    const theta = (1 - i / n) * Math.PI
    return [c + Math.cos(theta) * radius, spring + Math.sin(theta) * radius, z]
  }
  const sidewall = (a: number, d: number, u: number, v: number, cap: number) => {
    b.prism(
      a,
      d,
      -half,
      half,
      u,
      v,
      slope(b, a) - 0.091,
      slope(b, d) - 0.091,
      0xcac9c5,
      'ashlar',
      cap,
      false,
      false,
    )
  }
  sidewall(left, c - outside, POND - 0.8, POND - 0.8, 1)
  sidewall(c + outside, right, POND - 0.8, POND - 0.8, 2)
  const ribbon = b.detail ? 5 : 1
  for (let i = 0; i < n; ++i) {
    const [a, u] = point(i, outside, 0),
      [d, v] = point(i + 1, outside, 0)
    sidewall(a, d, u, v, 0)
    // The underside is genuinely hollow. Shading darkens toward the inside of the vault.
    for (let j = 0; j < ribbon; ++j) {
      const z0 = half * ((j * 2) / ribbon - 1),
        z1 = z0 + (2 * half) / ribbon
      const tone = j === 0 || j === ribbon - 1 ? 0x858577 : 0x6e7066
      const groove = j > 0 ? z0 + 0.021 : z0
      b.face('concrete', tone, [
        point(i, inside, groove),
        point(i + 1, inside, groove),
        point(i + 1, inside, z1),
        point(i, inside, z1),
      ])
      if (j > 0)
        b.face('concrete', 0x3e433e, [
          point(i, inside, z0),
          point(i + 1, inside, z0),
          point(i + 1, inside, groove),
          point(i, inside, groove),
        ])
    }
    for (const side of [-1, 1]) {
      const z = side * half
      const pts = [
        point(i, inside, z),
        point(i + 1, inside, z),
        point(i + 1, outside, z),
        point(i, outside, z),
      ]
      b.face('concrete', pick(Math.floor(i / 3)), side > 0 ? pts : pts.reverse())
      if (b.detail && i % 3 === 0 && i > 0) {
        const v = z + side * 0.004
        const s = [
          point(i, inside, v),
          point(i + 0.079, inside, v),
          point(i + 0.079, outside, v),
          point(i, outside, v),
        ]
        b.face('concrete', 0x69695c, side > 0 ? s : s.reverse())
      }
    }
  }
  for (const side of [-1, 1]) {
    const z = side * half
    for (const sign of [-1, 1]) {
      const s = c + 3.51 * sign,
        y = slope(b, s) - 0.159
      b.box(s - 0.165, s + 0.165, z - 0.096, z + 0.096, POND - 0.63, y, 0x9d9b8e)
      b.box(s - 0.247, s + 0.247, z - 0.249, z + 0.249, y - 0.23, y + 0.012, 0x8b7c69)
      for (let k = 0; k < 2; k++) {
        const x = sign < 0 ? left + k * 0.94 : right - (k + 1) * 0.94
        b.box(x, x + 0.937, z - 0.031, z + 0.031, POND - 0.14, POND + 0.17, 0x7a7a6f)
      }
    }
    const top = BASE + b.line.rise
    b.box(c - halfTop, c + halfTop, z - 0.091, z + 0.091, top - 0.321, top - 0.06, lintel)
    if (b.detail) {
      const f = z + side * 0.094,
        sx = side * halfTop * 0.935
      b.face(
        'inscription',
        0xffffff,
        [
          [c - sx, top - 0.306, f],
          [c + sx, top - 0.306, f],
          [c + sx, top - 0.077, f],
          [c - sx, top - 0.077, f],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      )
    }
  }
}

function stairs(b: Bridge): void {
  const { left, right, center, halfTop, tread } = b.line.arch
  const h = b.line.half,
    dz = b.line.rise / 12
  // The mapped path carries on east of the abutment.
  for (const [s, e] of [
    [0, left],
    [right, b.line.length],
  ]) {
    b.box(s, e, -h, h, BASE - 0.31, BASE, oldStone, 'paving')
  }
  for (let i = 0; i < 12; ++i) {
    for (const sign of [-1, 1]) {
      const s = sign < 0 ? left + i * tread : right - (i + 1) * tread
      const e = s + tread
      const y = BASE + (i + 1) * dz
      b.prism(
        s,
        e,
        -h,
        h,
        slope(b, s) - 0.103,
        slope(b, e) - 0.103,
        y,
        y,
        pick(i * 2 + sign),
        'concrete',
        sign < 0 ? 1 : 2,
        true,
        false,
      )
      if (!b.detail) continue
      const r = sign < 0 ? s : e
      const lip = sign < 0 ? r + 0.03 : r - 0.03
      b.box(lip - 0.027, lip + 0.027, -h + 0.04, h - 0.04, y - 0.036, y + 0.002, 0xc9bba4)
      const joint = 0.62 * Math.sin(i * 7.79 + sign * 1.6)
      b.face('concrete', 0x76695b, [
        [s, y + 0.004, joint],
        [s, y + 0.004, joint + 0.012],
        [e, y + 0.004, joint + 0.012],
        [e, y + 0.004, joint],
      ])
    }
  }
  const top = BASE + b.line.rise
  b.box(center - halfTop, center + halfTop, -h, h, top - 0.15, top, 0xbab09e)
}

function guards(b: Bridge): void {
  const { center, left, right, halfTop, tread } = b.line.arch
  const h = b.line.half
  for (const side of [-1, 1]) {
    const v = (h - 0.101) * side
    for (const [s, e] of [
      [left, center - halfTop],
      [center - halfTop, center + halfTop],
      [center + halfTop, right],
    ]) {
      b.prism(
        s,
        e,
        v - 0.139,
        v + 0.139,
        slope(b, s) - 0.15,
        slope(b, e) - 0.15,
        slope(b, s) + 0.152,
        slope(b, e) + 0.152,
        0xa69b86,
      )
    }
    const x0 = left + 5 * tread,
      x1 = right - 5 * tread
    const joints = [x0, center - halfTop, center + halfTop, x1]
    for (let j = 0; j < joints.length - 1; j++) {
      const s = joints[j],
        e = joints[j + 1]
      b.prism(
        s,
        e,
        v - 0.096,
        v + 0.096,
        slope(b, s) + 0.126,
        slope(b, e) + 0.126,
        slope(b, s) + 0.63,
        slope(b, e) + 0.63,
        coping,
      )
      if (b.detail)
        b.prism(
          s,
          e,
          v - 0.103,
          v + 0.103,
          slope(b, s) + 0.601,
          slope(b, e) + 0.601,
          slope(b, s) + 0.637,
          slope(b, e) + 0.637,
          0xccc6b9,
        )
    }
    for (const s of joints) {
      const y = slope(b, s)
      b.box(s - 0.092, s + 0.092, v - 0.106, v + 0.106, y + 0.118, y + 0.699, 0x9a968d)
      b.box(s - 0.116, s + 0.116, v - 0.118, v + 0.118, y + 0.672, y + 0.916, 0xb8b3aa)
      if (b.detail) b.box(s - 0.106, s + 0.106, v - 0.108, v + 0.108, y + 0.9, y + 0.938, 0xccc3b4)
    }
    // Three scallops where the parapet returns to each stepped approach.
    for (const sign of [-1, 1]) {
      const x = sign < 0 ? x0 : x1
      const height = (q: number) => {
        const f = Math.abs(q - x) / (tread * 3)
        return slope(b, q) + 0.15 + 0.47 * (1 - f) + Math.abs(Math.sin(3 * Math.PI * f)) * 0.058
      }
      const n = b.detail ? 18 : 3
      for (let i = 0; i < n; ++i) {
        const u = x + (sign * 3 * tread * i) / n,
          v1 = x + (sign * 3 * tread * (i + 1)) / n
        const a = Math.min(u, v1),
          e = Math.max(u, v1)
        b.prism(
          a,
          e,
          v - 0.096,
          v + 0.096,
          slope(b, a) + 0.128,
          slope(b, e) + 0.128,
          height(a),
          height(e),
          coping,
          'concrete',
          0,
          true,
          false,
        )
      }
    }
  }
}

/** Reconstruct the centre paving stone's spiral lotus relief with shallow stone strips. */
function rosette(b: Bridge): void {
  const s = b.line.arch.center,
    y = BASE + b.line.rise + 0.009
  b.box(s - 0.436, s + 0.436, -0.436, 0.436, y - 0.014, y, 0xa29883)
  b.box(s - 0.416, s + 0.416, -0.416, 0.416, y - 0.002, y + 0.004, 0xb7aa91)
  for (let i = 0; i < 8; i++) {
    const theta = (i * Math.PI) / 4
    const point = (f: number, r: number, z: number): XYZ => {
      const a = theta + f * 1.39,
        p = 0.035 + f * 0.278 + r
      return [s + Math.cos(a) * p, y + z, Math.sin(a) * p]
    }
    for (let j = 0; j < 10; ++j) {
      const u = j / 10,
        v = (j + 1) / 10
      const w = (t: number) => Math.sin(t * Math.PI) * 0.043 + 0.002
      b.face('concrete', 0x807563, [
        point(u, -0.007, 0.007),
        point(v, -0.007, 0.007),
        point(v, w(v), 0.01),
        point(u, w(u), 0.01),
      ])
      b.face('concrete', 0xc2b59d, [
        point(u, w(u), 0.01),
        point(v, w(v), 0.01),
        point(v, w(v) + 0.01, 0.008),
        point(u, w(u) + 0.01, 0.008),
      ])
    }
  }
  const pos = (u: number, r: number): XYZ => [s + Math.cos(u) * r, y + 0.014, Math.sin(u) * r]
  for (let k = 0; k < 64; k++) {
    const a = (Math.PI * k) / 32,
      c = (Math.PI * (k + 1)) / 32
    b.face('concrete', 0x8f846e, [pos(a, 0.35), pos(c, 0.35), pos(c, 0.36), pos(a, 0.36)])
  }
  // Paired carved scrolls approach the four corners of the square centre stone.
  for (const signX of [-1, 1])
    for (const signZ of [-1, 1]) {
      const relief = (f: number, w: number, invert: boolean): XYZ => {
        const angle = f * Math.PI * 1.84 + 0.82
        const radius = 0.059 * (1 - f * 0.74) + w
        const u = 0.3 + Math.sin(angle) * radius
        const v = 0.356 + Math.cos(angle) * radius
        return [s + signX * (invert ? v : u), y + 0.011, signZ * (invert ? u : v)]
      }
      for (const flip of [false, true])
        for (let j = 0; j < 12; j++) {
          const u = j / 12,
            v = (j + 1) / 12
          const p = [relief(u, 0, flip), relief(v, 0, flip), relief(v, 0.008, flip), relief(u, 0.008, flip)]
          if ((signX === signZ) !== flip) p.reverse()
          b.face('concrete', 0x827963, p)
        }
    }
  b.post(s, 0, y + 0.001, y + 0.016, 0.056, 0.038, 0xc3b59a, 'concrete', 16)
}

/** Stone revetment and floating leaves local to the pond in the field photographs. */
function* pondDetail(b: Bridge): Generator<void> {
  const { center, left, right } = b.line.arch
  const rocks = [
    [left + 0.11, -1.98, 0.71],
    [left + 0.31, -2.94, 0.5],
    [left + 0.51, 2.06, 0.6],
    [left + 0.79, 3.03, 0.46],
    [right - 0.1, -2.21, 0.61],
    [right + 0.12, -3.12, 0.53],
    [right + 0.18, 2.16, 0.75],
    [right + 0.44, 3.24, 0.52],
  ]
  rocks.forEach(([x, z, scale], i) => {
    const top = BASE + scale * (0.55 + 0.25 * Math.sin(i * 4.5)),
      n = b.detail ? 14 : 6
    const ring = (k: number, u: number): XYZ => {
      const a = (k * Math.PI * 2) / n + i
      const crag = Math.sin(3 * a + i + u) * Math.cos(6 * a + 9 * u - i)
      const radius = scale * (1.16 + 0.13 * Math.sin(2 * a + 6 * u) + 0.14 * crag) * Math.sqrt(1 - u ** 4)
      const y = POND - 0.23 + (top - POND + 0.23) * u
      return [
        x + Math.cos(a) * radius + u * Math.sin(i * 8) * 0.26,
        y + (1 - u ** 4) * (Math.sin(2 * a - i) * 0.066 + crag * 0.059),
        z + Math.sin(a) * radius * 0.97 + Math.cos(i * 11) * u * 0.25,
      ]
    }
    const bands = b.detail ? [0, 0.23, 0.5, 0.73, 0.862, 0.943, 0.989] : [0, 0.48, 0.9]
    for (let k = 0; k < n; ++k) {
      for (let j = 1; j < bands.length; j++) {
        const a = ring(k, bands[j - 1]),
          d = ring(k + 1, bands[j - 1])
        const a1 = ring(k, bands[j]),
          d1 = ring(k + 1, bands[j])
        const hue = j === 1 ? 0x757865 : i % 2 ? 0x959287 : 0xaaa392
        b.face('concrete', hue, [a, a1, d1])
        b.face('concrete', hue, [a, d1, d])
      }
      const t = bands.at(-1)!
      b.face('concrete', 0xb0aa9a, [ring(0, 1), ring(k + 1, t), ring(k, t)])
    }
  })
  yield
  if (!b.detail) return
  for (const [dx, dz, density] of [
    [-3.05, 3.32, 21],
    [1.67, 5.12, 24],
    [3.71, -4.44, 15],
    [-2.83, -5.04, 16],
  ]) {
    for (let j = 0; j < density; ++j) {
      const theta = j * 2.39996 + dx,
        r = Math.sqrt(j) * 0.354
      const s = center + dx + Math.cos(theta) * r,
        t = dz + Math.sin(theta) * r
      const h = POND + 0.046 + (j % 7 === 0 ? 0.135 : 0.018 * (j % 3))
      const radius = 0.122 + ((j * 17) % 13) * 0.009
      const v = (k: number, u = 1): XYZ => {
        const angle = (k * Math.PI * 1.86) / 16 + theta
        const r = radius * u * (1 + Math.sin(angle * 5 + j) * 0.055)
        return [
          s + Math.cos(angle) * r,
          h + u * (0.017 * Math.sin(angle * 3) + 0.025),
          t + Math.sin(angle) * r,
        ]
      }
      for (let k = 0; k < 16; ++k) {
        const rgb = [0x557953, 0x5a7e42, 0x6e8745, 0x537755][j % 4]
        b.face('foliage', rgb, [[s, h, t], v(k + 1), v(k)])
        if (k % 2 === 0) {
          const a = v(k, 0.8),
            d = v(k + 0.072, 0.8)
          a[1] += 0.003
          d[1] += 0.003
          b.face('foliage', 0x95a066, [[s, h + 0.003, t], d, a])
        }
      }
      if (j % 7 === 0) b.post(s, t, POND - 0.08, h, 0.008, 0.009, 0x566640, 'foliage', 4)
      if (j % 8 === 7) yield
    }
  }
}

export function* shangyi(b: Bridge): Generator<void> {
  arch(b)
  yield
  stairs(b)
  guards(b)
  if (b.detail) rosette(b)
  yield
  if (b.line.deck.id === 'w351181088') yield* pondDetail(b)
}
