/**
 * Xiayu Hall. Three dining levels at the bend of the cherry-tree walk.
 * The river facade steps back from the water. The curved entrance wall faces
 * the southern plaza. Details follow the campus's August 2021 renovation.
 */
import { Craft, Wall, PALETTE as C, v3 } from './craft.ts'
import type { V } from './craft.ts'
import { dir, mix, mul, normal, plus, sub, unit, xiayuPlan } from './plan.ts'
import type { P, Ring } from './plan.ts'
import { curtain, entryDoors, handrail, roofCoping, seams, stair, vent } from './details.ts'

type Plan = ReturnType<typeof xiayuPlan>
const HONEY = 0xd6c6ae
const PALE = 0xe3dccf
const ASH = 0xbcbdb6
const SILVER = 0xa9b2b3
const FRAME = 0x697777
const GLASS = 0x698891
const STAIR = 0xbcb6ad
const TINT = 0x53616a
const GRILLE = 0x515b62
const SILL = 0.688
const L2 = 4.897
const L3 = 9.505
const ROOF = 13.95
const UP: V = [0, 1, 0]

/** Low setbacks are derived from the river edge of the OSM footprint.
 * P8→P12 forms the long southwest wall. P7→P0 faces the river. */
function tiers(c: Craft, plan: Plan) {
  const { p, at, ds } = plan
  const paths: Ring[] = []
  for (const [i, start, stop, boundary] of [
    [0, -0.115, L2, 7],
    [1, L2, L3, 5],
    [2, L3, ROOF, 2],
  ]) {
    const s0 = [0, 11.15, 22.4][i]
    const side = p.slice(0, boundary + 1)
    // Round the ends of the two upper galleries instead of flattening the
    // whole waterside glazing into individual straight setback walls.
    const cornerStart = p[boundary],
      cornerEnd = at(s0)
    const out = normal(unit(sub(cornerEnd, cornerStart)))
    const pieces = i === 0 ? 1 : c.detail ? 9 : 5
    for (let k = 1; k < pieces; k++) {
      const t = k / pieces
      side.push(plus(mix(cornerStart, cornerEnd, t), out, Math.sin(Math.PI * t) * (i === 1 ? 1.74 : 1.23)))
    }
    const lastGlass = boundary + pieces - 1
    const count = c.detail ? 24 : 12
    for (let j = 0; j <= count; j++) side.push(at(s0 + ((ds[4] - s0) * j) / count))
    side.push(...p.slice(13))
    paths.push(side)
    c.solid(side, start, stop, ASH, 'stone', i === 2 ? 0x9ba29f : 0xb9b3a6, false)
    // Continuous curtain on the northern convex arc and its side returns.
    for (let j = 0; j <= lastGlass; j++) {
      const a = side[j],
        b = side[j + 1]
      const w = new Wall(c, a, b)
      const low = i === 0 ? 0.34 : start + 0.123
      curtain(w, low, stop - 0.5, 1, {
        glass: GLASS,
        frame: FRAME,
        accent: SILVER,
        bay: i === 0 ? 2.22 : 2.59,
        z: 0.054,
        ledge: 0.089,
        spandrel: 0x869694,
        noRibs: !c.detail,
      })
      w.trim(0, w.length, stop - 0.578, stop - 0.123, 0.015, 0.156, 0xaeb9b9, 'metal')
      w.trim(0, w.length, stop - 0.137, stop + 0.032, 0.015, 0.238, 0xc3c9c6, 'metal')
      if (c.detail) {
        const parts = Math.max(2, Math.round(w.length / 1.348))
        for (let m = 0; m <= parts; m++) {
          const u = (m * w.length) / parts
          w.panel(u - 0.021, u + 0.021, low, stop - 0.064, 0.116, C.pale, 'metal')
        }
      }
      if (i === 0) w.trim(0, w.length, 0.021, 0.357, 0.012, 0.152, ASH, 'stone')
      if ((i === 0 && j >= 5) || (i === 1 && j >= 2)) {
        handrail(c, a, b, stop + 0.044, stop + 0.044, 1.015, 1.82, C.silver, 3, j !== (i === 0 ? 5 : 2))
      }
    }
    if (i === 0 || i === 1) {
      // Set-back gallery spaces. Published plans proposed further outdoor seats.
      // The new seating itself is not asserted as installed.
      const a = side[boundary],
        b = side[lastGlass + 1]
      const n = unit(normal(sub(b, a)))
      const w = new Wall(c, plus(a, n, -0.332), plus(b, n, -0.332))
      for (let j = 1; j < 5; j++) {
        const y = stop + 0.009
        const v = -1.13 * j
        c.line(
          w.p(0, v),
          w.p(Math.max(1, w.length - 0.29 * j), v),
          y,
          y + 0.015,
          0.017,
          0x96918a,
          'stone',
          false,
        )
      }
    }
  }
  const back: Ring = [p[15], p[16], p[17], p[0]]
  for (let i = 0; i < 3; i++) {
    const w = new Wall(c, back[i], back[i + 1])
    for (let j = 0; j < 3; j++) {
      const y = [0.19, L2, L3][j],
        h = [L2, L3, ROOF][j]
      const n = Math.max(2, Math.round(w.length / 3.32))
      const dx = w.length / n
      if (i === 2) {
        curtain(w, y, h - 0.246, 1, {
          bay: 2.55,
          z: 0.053,
          frame: 0x667778,
          glass: 0x657c87,
          accent: C.silver,
        })
      } else {
        w.panel(0, w.length, y, h, 0.033, i === 1 ? 0xbbad9c : ASH)
        for (let k = 0; k < n; k++) {
          const x = (k + 0.5) * dx,
            wide = i === 0 && k % 3 !== 2
          const hw = wide ? dx * 0.382 : 0.531
          w.panel(x - hw - 0.065, x + hw + 0.065, y + 1.063, y + 3.479, 0.052, FRAME, 'metal')
          w.panel(
            x - hw,
            x + hw,
            y + 1.134,
            y + 3.412,
            0.067,
            GLASS,
            (k + j) % 4 ? 'glass' : 'metal',
            0.71,
            1.19,
          )
          if (c.detail) {
            w.panel(x - 0.032, x + 0.032, y + 1.09, y + 3.44, 0.094, FRAME, 'metal')
            w.panel(x - hw, x + hw, y + 2.852, y + 2.905, 0.096, FRAME, 'metal')
            w.trim(x - hw - 0.069, x + hw + 0.069, y + 0.994, y + 1.073, 0.048, 0.235, 0xbabeb8)
          }
        }
      }
      w.trim(0, w.length, h - 0.205, h - 0.031, 0.017, 0.181, C.pale)
    }
  }
  // Service entrance on the south side is visually separate from the public plaza.
  const side = new Wall(c, p[14], p[15]),
    L = side.length
  side.panel(0, L, 0.08, ROOF, 0.014, 0xbfac98)
  for (let f = 0; f < 3; f++) {
    const y = [0.18, L2, L3][f]
    const n = 11,
      dx = (L - 1.96) / n
    for (let j = 0; j < n; j++) {
      const x = 0.98 + j * dx
      if (f === 0 && (j === 3 || j === 4 || j === 8)) {
        side.trim(x + 0.158, x + dx - 0.153, 0.094, 3.613, 0.013, 0.132, 0x757f80)
        if (c.detail)
          for (let k = 0; k < 15; k++) {
            const ay = 0.336 + 0.201 * k
            side.panel(x + 0.265, x + dx - 0.24, ay, ay + 0.035, 0.159, C.strip, 'metal')
          }
      } else if (j < 3 || j >= 8) {
        side.panel(x + 0.282, x + dx - 0.287, y + 0.883, y + 3.192, 0.054, 0x596d71, 'metal')
        side.panel(x + 0.344, x + dx - 0.33, y + 0.947, y + 3.138, 0.073, GLASS, 'glass', 0.74, 1.1)
        if (c.detail)
          for (let k = 1; k <= 2; k++) {
            const u = x + (dx * k) / 3
            side.panel(u - 0.027, u + 0.027, y + 0.906, y + 3.154, 0.113, FRAME, 'metal')
          }
      } else {
        const z = x + dx / 2
        side.panel(z - 0.829, z + 0.829, y + 2.766, y + 3.348, 0.083, TINT, 'glass')
      }
    }
    side.trim(0, L, y + 3.794, y + 3.963, 0.014, 0.277, PALE, 'stone')
  }
  side.box(13.11, 22.959, 3.564, 3.758, 0.019, 1.59, 0x83908e, 'metal')
  for (const [a, b] of [
    [p[12], p[13]],
    [p[13], p[14]],
  ]) {
    const w = new Wall(c, a, b)
    w.panel(0, w.length, 0.091, ROOF, 0.027, HONEY)
    seams(w, 0.37, ROOF, 0.04, 0xb7aa9c, 1.724, 0.904, 0.014)
    for (let i = 0; i < 3; i++) {
      const y = 1.97 + i * 4.22,
        l = w.length
      w.panel(l * 0.345, l * 0.613, y, y + 0.78, 0.058, GLASS, 'glass')
      w.trim(l * 0.34, l * 0.618, y - 0.081, y, 0.036, 0.17, C.concrete, 'stone')
    }
  }
  const cap = paths[2]
  roofCoping(c, cap, ROOF, 0.526, 0.192, C.pale, ASH)
  // Grouped rooftop condensers are visible in the university flyover.
  const checks = (x: number, z: number) => {
    let odd = false
    for (let i = 0, j = cap.length - 1; i < cap.length; j = i++) {
      const a = cap[i],
        b = cap[j]
      if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd
    }
    return odd
  }
  for (const [x0, z0, n, step, az] of [
    [-5, -7.6, 6, 2.12, 0.05],
    [-5, -4.69, 5, 2.12, 0.05],
    [11.9, 12.613, 7, 2.36, 0],
    [1.75, 18.3, 9, 2.36, 0],
    [-17.2, 5.36, 4, 2.06, 1.204],
  ]) {
    for (let i = 0; i < n; i++) {
      const p = plus([x0, z0], dir(az), i * step)
      if (!checks(p[0] - 1.44, p[1] - 1.42) || !checks(p[0] + 1.44, p[1] + 1.42)) continue
      vent(c, p, ROOF, 1.729, 1.963, 1.042, az, 0xafbdbc)
      if (c.detail) c.cylinder(p, 0.568, ROOF + 1.08, ROOF + 1.147, 0x556467, 'metal', 12)
    }
  }
  c.box(11.2, 4.2, 10.63, 3.158, ROOF, ROOF + 1.072, 0xc4b6a6, 'stone')
  c.box(11.2, 4.2, 10.9, 3.44, ROOF + 1.068, ROOF + 1.164, 0x999b95, 'metal')
  if (c.detail) {
    for (let i = 0; i < 5; i++)
      c.box(3.6 + i * 1.22, 11.531, 0.384, 3.87, ROOF + 0.016, ROOF + 0.448, 0xab7762, 'metal')
    c.box(12.476, 8.315, 19.99, 0.724, ROOF + 0.023, ROOF + 0.376, C.rail, 'metal')
    c.box(2.83, 2.913, 0.73, 11.575, ROOF + 0.045, ROOF + 0.355, C.rail, 'metal')
  }
}

/** Screen rises smoothly toward the upper entry. */
function curvedWall(c: Craft, plan: Plan) {
  const { at, ds } = plan
  const n = c.detail ? 72 : 28,
    L = ds[4]
  const top = (s: number) => 5.85 + 9.54 * Math.sin((Math.min(1, s / (L * 0.94)) * Math.PI) / 2)
  function point(s: number, shift: number): P {
    const d = unit(sub(at(Math.min(L, s + 0.137)), at(Math.max(0, s - 0.137))))
    return plus(at(s), normal(d), shift)
  }
  for (let i = 0; i < n; i++) {
    const u = (L * i) / n,
      v = (L * (i + 1)) / n,
      h = top(u),
      k = top(v)
    const a = point(u, 0.209),
      b = point(v, 0.209)
    const a1 = point(u, -0.157),
      b1 = point(v, -0.157)
    c.face([v3(a, -0.02), v3(b, -0.02), v3(b, k), v3(a, h)], HONEY, 'stone', undefined, [0.79, 0.79, 1, 1])
    c.face([v3(b1, 0.17), v3(a1, 0.17), v3(a1, h), v3(b1, k)], ASH, 'stone')
    c.face([v3(a, h), v3(b, k), v3(b1, k), v3(a1, h)], FRAME, 'metal', UP)
    c.face(
      [
        v3(point(u, 0.279), h - 0.16),
        v3(point(v, 0.279), k - 0.16),
        v3(point(v, 0.279), k + 0.044),
        v3(point(u, 0.279), h + 0.044),
      ],
      GRILLE,
      'metal',
    )
    if (c.detail) {
      if (i % 3 === 0) c.panel(point(u, 0.228), point(u + 0.012, 0.228), 0.073, h - 0.161, 0xb9ad9a)
      for (let y = 0.61; y < Math.min(h, k) - 0.21; y += 0.93)
        c.panel(point(u, 0.217), point(v, 0.217), y, y + 0.011, 0xb9ae9e)
    }
  }
  const strip = (s: number, lo: number, hi: number) => {
    const wall = new Wall(c, point(s - 0.294, 0.241), point(s + 0.294, 0.241))
    wall.panel(0, wall.length, lo, hi, 0, FRAME, 'metal')
    wall.panel(0.045, wall.length - 0.043, lo + 0.05, hi - 0.052, 0.029, 0x678088, 'glass', 0.79, 1.29)
    wall.trim(-0.027, wall.length + 0.023, lo - 0.081, lo - 0.012, 0, 0.092, PALE, 'stone')
  }
  for (const q of [3.47, 4.62, 6.78, 7.93]) strip(q, SILL + 0.059, 3.816)
  for (const q of [10.17, 11.39, 14.63, 15.84]) strip(q, 5.404, 8.148)
}

function canopy(w: Wall, y: number, span: number, depth: number) {
  const c = w.c,
    l = w.length,
    a = (l - span) / 2,
    b = (l + span) / 2
  w.box(a, b, y - 0.139, y - 0.026, 0.057, depth, 0x778c94, 'metal')
  w.box(a - 0.057, b + 0.057, y - 0.144, y + 0.049, depth - 0.064, depth + 0.085, 0x47555c, 'metal')
  const n = Math.max(3, Math.round(span / 1.379))
  for (let i = 0; i <= n; i++) {
    const u = a + (span * i) / n
    w.box(u - 0.044, u + 0.044, y - 0.18, y + 0.022, 0.03, depth + 0.07, 0x4f5c60, 'metal')
    if (i === 0 || i === n || i === Math.floor(n / 2))
      c.beam(v3(w.p(u, depth - 0.153), y + 0.019), v3(w.p(u, 0.066), y + 1.049), 0.045, 0.044, FRAME)
  }
  if (c.detail)
    for (let j = 1; j < 3; j++) {
      const z = ((depth - 0.043) * j) / 3
      w.box(a, b, y - 0.129, y + 0.041, z - 0.037, z + 0.037, 0x394b50, 'metal')
    }
}

function monument(c: Craft, p: P, axis: number) {
  const point = (s: number, d: number) => plus(plus(p, dir(axis), s), dir(axis + Math.PI / 2), d)
  const limestone = 0xd4c6b0
  c.box(...p, 0.767, 0.788, 0.108, 0.436, 0xc6bda8, 'stone', axis)
  c.box(...p, 0.811, 0.847, 0.429, 0.521, limestone, 'stone', axis)
  if (!c.detail) {
    c.cylinder(p, 0.271, 0.521, 1.233, limestone, 'stone', 8)
    return
  }
  // Compact carved end blocks, approximating the paired stone guardians.
  const sculpt = (center: P, y: number, rx: number, rz: number, ry: number, col: number) => {
    const N = 10,
      M = 6
    const v = (t: number, j: number): V => {
      const a = (j / M - 0.5) * Math.PI,
        b = (t / N) * Math.PI * 2
      return [
        center[0] + rx * Math.cos(a) * Math.cos(b),
        y + ry * Math.sin(a),
        center[1] + rz * Math.cos(a) * Math.sin(b),
      ]
    }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const a = v(i, j),
          b = v(i + 1, j),
          d = v(i, j + 1),
          e = v(i + 1, j + 1)
        const out: V = [(a[0] + e[0]) / 2 - center[0], (a[1] + e[1]) / 2 - y, (a[2] + e[2]) / 2 - center[1]]
        c.face(j === 0 ? [a, e, d] : j === M - 1 ? [a, b, d] : [a, b, e, d], col, 'stone', out)
      }
  }
  sculpt(point(0, -0.077), 0.782, 0.237, 0.231, 0.319, limestone)
  sculpt(point(0, 0.034), 1.076, 0.265, 0.237, 0.23, limestone)
  sculpt(point(0, 0.204), 1.038, 0.133, 0.121, 0.116, 0xc4b497)
  for (const s of [-1, 1]) {
    sculpt(point(s * 0.149, 0.155), 0.674, 0.082, 0.083, 0.17, limestone)
    sculpt(point(s * 0.175, -0.034), 1.22, 0.073, 0.081, 0.103, limestone)
  }
}

function entrance(c: Craft, plan: Plan) {
  const { a, b, at, ds } = plan
  // First-floor entrance and bent shallow fan of public steps.
  const low = new Wall(c, at(9.25), at(17.71))
  const L = low.length
  low.box(-0.15, L + 0.137, -0.056, SILL, -0.117, 0.566, STAIR)
  low.box(-0.173, L + 0.171, SILL, 4.128, -0.464, 0.191, 0xc8bba9)
  entryDoors(low, L * 0.27, L * 0.391, SILL, 3.12, 0.294, 4, FRAME)
  entryDoors(low, L * 0.743, L * 0.391, SILL, 3.12, 0.294, 4, FRAME)
  canopy(low, 4.055, L + 0.69, 2.021)
  for (let i = 0; i < 4; i++) {
    const y = SILL - (i + 1) * 0.144
    const n = c.detail ? 12 : 6
    for (let j = 0; j < n; j++) {
      const u = (L * j) / n,
        v = (L * (j + 1)) / n
      const radius = (x: number) => 1.125 + 0.394 * i + 0.55 * Math.sin((Math.PI * x) / L)
      const d = radius(u),
        e = radius(v)
      const p = low.p(u, d),
        q = low.p(v, e)
      c.panel(p, q, y, y + 0.144, 0x9c9991)
      c.face(
        [
          v3(p, y + 0.144),
          v3(q, y + 0.144),
          v3(low.p(v, i ? e - 0.394 : 0.5), y + 0.144),
          v3(low.p(u, i ? d - 0.394 : 0.5), y + 0.144),
        ],
        0xc8c5ba,
        'stone',
        UP,
      )
    }
  }
  const high = new Wall(c, a, b),
    width = high.length
  high.box(-0.426, width + 0.39, L2 - 0.86, L2 + 3.373, -0.464, 0.382, PALE)
  for (let i = 0; i < 3; i++) {
    const l = ((i + 0.5) * width) / 3
    entryDoors(high, l, width / 3 - 0.239, L2 + 0.073, 2.83, 0.418, 2, SILVER)
    high.panel(l - 1.21, l + 1.21, L2 + 2.912, L2 + 3.497, 0.456, GLASS, 'glass')
    high.panel(l - 0.071, l + 0.071, L2 + 2.91, L2 + 3.49, 0.491, SILVER, 'metal')
    high.panel(l - 1.166, l + 1.166, L2 + 1.22, L2 + 1.31, 0.51, 0x9f5052)
  }
  high.box(-0.45, width + 0.443, L2 + 3.483, L2 + 4.805, -0.14, 1.849, 0xb7b8b0)
  for (let i = 0; i < 4; i++) {
    const u = (i * width) / 3
    high.box(u - 0.104, u + 0.104, L2 + 3.229, L2 + 3.484, 0.149, 1.842, PALE)
    if (i < 3) c.cylinder(high.p(u + width / 6, 1.373), 0.137, L2 + 3.437, L2 + 3.489, 0xffe1aa, 'lamp', 10)
  }
  const bay = new Wall(c, high.p(-0.195, 1.127), high.p(width + 0.218, 1.127))
  curtain(bay, L2 + 4.806, L2 + 7.264, 1, {
    bay: 1.704,
    z: 0.016,
    spandrel: 0x7a8586,
    frame: 0xbac4c3,
    glass: 0x72909b,
    noRibs: true,
  })
  for (const u of [-0.186, width + 0.185])
    high.box(u - 0.101, u + 0.101, L2 + 4.798, L2 + 7.312, -0.109, 1.385, PALE)
  canopy(high, L2 + 7.311, width + 0.244, 2.714)

  const front = new Wall(c, high.p(0, 0.827), high.p(width, 0.827))
  const y0 = 0.118,
    y1 = L2 + 0.079
  stair(front, y0, y1, 9.584, 32, 0xbeb6a7, [], 1.174, false)
  high.box(-0.148, width + 0.144, 0.115, y1, -0.105, 0.829, STAIR)
  for (const x of [-0.09, width + 0.09]) {
    const points = [
      [0.364, y1],
      [0.827, y1],
      [5.032, y0 + (y1 - y0) / 2],
      [6.206, y0 + (y1 - y0) / 2],
      [10.411, y0],
    ]
    for (let j = 0; j < points.length - 1; j++) {
      const [z0, h0] = points[j],
        [z1, h1] = points[j + 1]
      for (const side of [-1, 1]) {
        const w = x + side * 0.175
        c.face(
          [
            v3(high.p(w, z0), 0.063),
            v3(high.p(w, z1), 0.063),
            v3(high.p(w, z1), h1 + 0.646),
            v3(high.p(w, z0), h0 + 0.646),
          ],
          HONEY,
          'stone',
          v3(mul(high.d, side), 0),
        )
      }
      c.face(
        [
          v3(high.p(x - 0.176, z0), h0 + 0.646),
          v3(high.p(x + 0.176, z0), h0 + 0.646),
          v3(high.p(x + 0.176, z1), h1 + 0.646),
          v3(high.p(x - 0.176, z1), h1 + 0.646),
        ],
        PALE,
        'stone',
        UP,
      )
      c.beam(v3(high.p(x, z0), h0 + 0.68), v3(high.p(x, z1), h1 + 0.68), 0.385, 0.06, 0x8c8980)
    }
    high.panel(x - 0.18, x + 0.18, 0.076, y0 + 0.697, 10.412, HONEY)
    monument(c, high.p(x, 10.042), high.angle)
  }
  // Free-standing metal fin screen on the right of the upper entrance.
  const end = at(ds[4])
  const screen = new Wall(c, plus(b, high.d, 0.12), end)
  const w = screen.length
  screen.box(0.051, w - 0.052, 0.189, 13.65, 0.282, 0.746, 0x667078, 'metal')
  screen.panel(0.447, w - 1.152, 4.249, 9.872, 0.829, 0x48515a, 'metal', 0.72, 1.018)
  const fins = c.detail ? 68 : 28
  for (let j = 0; j <= fins; j++) {
    const u = 0.021 + ((w - 0.042) * j) / fins
    const inset = u > 0.46 && u < w - 1.251
    if (inset) {
      screen.trim(u - 0.031, u + 0.031, 0.123, 4.276, 0.621, 1.051, GRILLE)
      screen.trim(u - 0.031, u + 0.031, 9.845, 13.788, 0.632, 1.054, GRILLE)
    } else screen.trim(u - 0.031, u + 0.031, 0.139, 13.786, 0.613, 1.067, GRILLE)
  }
  screen.trim(0, w, 13.722, 13.826, 0.04, 1.107, 0x545b60)
  screen.trim(0.405, w - 1.148, 4.173, 4.326, 0.737, 1.094, TINT)
  screen.trim(0.405, w - 1.148, 9.786, 9.925, 0.737, 1.094, TINT)
  screen.label(w - 4.307, w - 1.113, 10.33, 11.516, 1.148, '夏雨厅', 0xf2edda, false, true)
  if (c.detail)
    for (let i = 0; i < 9; i++) {
      const u = ((i + 0.5) * w) / 9
      screen.box(u - 0.182, u + 0.182, 0.081, 0.232, 1.21, 1.514, 0x3b474b, 'metal')
      screen.box(u - 0.118, u + 0.118, 0.232, 0.264, 1.251, 1.442, 0xdac297, 'lamp')
    }
}

export function buildXiayu(c: Craft) {
  const p = xiayuPlan(c.ctx)
  tiers(c, p)
  curvedWall(c, p)
  entrance(c, p)
}
