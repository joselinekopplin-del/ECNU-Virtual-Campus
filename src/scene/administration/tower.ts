import { Craft, Wall, PALETTE as C } from '../landmarks/craft.ts'
import { mix, type P, type Ring } from '../landmarks/plan.ts'
import { front, ENTRY_SLOPE, HEIGHT, plan, type Building } from './plan'

const wall = 0xe0dfd8,
  office = 0xcabda8,
  side = 0xc4bdab
const window = [0x627d8c, 0x617788, 0x698592, 0x627d83, 0x597585, 0x677d8b, 0x6c8793]
const floor = [0.12, 4.34, 8.33, 12.31, 15.82, 19.33, 22.84, 26.35, 29.86, 33.37, 36.88, 40.39, 43.9]
const TOP = 43.9
const WING = 12.31
const skylight = 0x658490,
  trim = 0x939fa0,
  sill = 0xa3b0b1

function ribbonGlass(
  w: Wall,
  u: number,
  v: number,
  y: number,
  h: number,
  count: number,
  seed: number,
  pos = 0.084,
) {
  if (v <= u) return
  const step = (v - u) / count,
    c = w.c
  // Separate glazing from its structural wall even at long, low-angle views.
  pos += 0.061
  if (!c.detail) {
    w.panel(u, v, y, y + h, pos, window[seed % window.length], 'glass', 0.76, 1.14)
    return
  }
  // No duplicate back surface. Thin jambs and sills provide the dark edge instead.
  for (let i = 0; i < count; i++) {
    const a = u + i * step
    w.panel(
      a + 0.031,
      a + step - 0.028,
      y,
      y + h,
      pos,
      window[(seed + i * 5) % window.length],
      'glass',
      0.71,
      1.12,
    )
    w.trim(a - 0.031, a + 0.032, y - 0.018, y + h + 0.01, 0.016, pos + 0.032, 0x86989f)
  }
  w.trim(u - 0.033, v + 0.023, y + h * 0.676, y + h * 0.676 + 0.036, pos - 0.012, pos + 0.021, 0x7a888d)
  w.trim(u - 0.032, v + 0.024, y - 0.063, y + 0.012, pos - 0.047, pos + 0.09, sill)
  w.trim(u - 0.032, v + 0.024, y + h - 0.024, y + h + 0.067, 0.024, pos + 0.058, C.silver)
}
function roofEdge(c: Craft, r: Ring, level: number, h = 0.56) {
  c.edge(r, (p, q) => {
    const a = new Wall(c, p, q)
    a.trim(0, a.length, level - 0.096, level + h, -0.198, 0.026, wall, 'stone')
    a.trim(0, a.length, level + h, level + h + 0.066, -0.251, 0.105, trim)
    if (c.detail) a.trim(0, a.length, level - 0.045, level, -0.12, 0.085, 0x86918e)
  })
}

function southOffice(c: Craft, p: P, q: P) {
  const w = new Wall(c, p, q)
  // The narrow glazed return, full-height corner mullion and horizontal bands
  // are visible from the Dongchuan Road and classroom side of the campus.
  for (let i = 0; i < 12; i++) {
    const y = floor[i],
      h = floor[i + 1] - y
    ribbonGlass(w, 0.64, 5.16, y + 0.41, h - 0.56, 3, i + 3, 0.12)
    w.trim(0.48, 5.22, y + 0.025, y + 0.25, 0, 0.264, 0xd8d6cc, 'stone')
    if (i < 3) {
      const starts = [6.88, 12.59, 18.3, 24.01, 29.72, 35.43, 41.14, 46.58]
      for (let k = 0; k < starts.length - 1; k++) {
        const a = starts[k],
          b = starts[k + 1]
        ribbonGlass(w, a + 0.08, b - 0.06, y + 0.24, h - 0.32, 3, i * 4 + k, 0.113)
        if (c.detail) w.trim(a + 0.054, b - 0.05, y + 0.035, y + 0.24, 0, 0.28, 0x9eacb0, 'metal')
      }
    } else {
      const x = 7.1,
        x2 = w.length - 0.59
      // Recessed spandrels separate nine long horizontal rows.
      const lintel = y + h - 0.12
      w.panel(x, x2, y + 0.03, lintel, 0.045, 0xa3aaa9, 'metal')
      w.panel(x, x2, y + 0.21, y + 0.79, 0.103, 0x67808c, 'metal', 0.78, 1.04)
      ribbonGlass(w, x + 0.06, x2 - 0.035, y + 0.845, 2.086, c.detail ? 29 : 1, i + 7, 0.135)
      w.trim(x - 0.08, x2 + 0.037, lintel - 0.255, lintel + 0.126, 0.0, 0.39, wall, 'stone')
      if (c.detail) {
        w.trim(x, x2, y + 0.17, y + 0.236, 0.075, 0.318, C.silver)
        for (let k = 1; k < 15; k++) {
          const a = x + (k * (x2 - x)) / 15
          w.trim(a - 0.028, a + 0.036, y + 0.09, y + 0.826, 0.046, 0.171, 0x829499)
        }
      }
    }
  }
  w.trim(5.18, 7.13, 0.38, TOP + 0.37, -0.01, 0.53, wall, 'stone')
  w.trim(0.04, 0.65, 0.18, TOP + 0.12, -0.014, 0.295, 0xd6d1c6, 'stone')
  w.trim(w.length - 0.58, w.length + 0.04, WING - 0.04, TOP + 0.56, -0.01, 0.484, wall, 'stone')
  w.trim(6.98, w.length - 0.47, TOP - 0.78, TOP + 0.26, -0.04, 0.49, wall, 'stone')
  w.trim(0.26, 6.02, TOP - 0.2, TOP + 0.22, -0.04, 0.39, side, 'stone')

  for (let k = 0; k < 8; k++) {
    const u = k === 7 ? 46.58 : 6.88 + k * 5.71
    w.box(u - 0.32, u + 0.32, 0.15, WING + 0.318, 0.09, 0.89, 0xdedcd0, 'stone')
    if (c.detail) {
      w.box(u - 0.41, u + 0.41, 0.11, 0.58, 0.04, 0.97, C.concrete, 'stone')
      w.trim(u - 0.25, u + 0.25, 0.62, WING, 0.88, 0.923, 0xcac6ba, 'stone')
    }
  }
  w.trim(0.41, w.length + 0.1, WING - 0.22, WING + 0.108, 0.018, 0.64, wall, 'stone')
  w.trim(6.95, w.length - 0.44, 8.22, 8.5, 0.052, 0.36, 0xb1b9b4, 'stone')
}

function entrance(c: Craft) {
  const width = 13.92,
    n = 6,
    depth = 0.365,
    start = 4.35
  const low = 0.088,
    level = 1.001
  for (let i = 0; i < n; i++) {
    const a = start - depth * i,
      b = a - depth,
      z = low + ((level - low) * (i + 1)) / n
    const wa = width / 2 + 0.8 * (1 - i / n),
      wb = wa - 0.8 / n
    c.solid(
      [front(-wa, a), front(wa, a), front(wb, b), front(-wb, b)],
      0.025,
      z,
      i % 2 ? 0xaaa496 : 0xb7af9e,
      'stone',
      0xc5bfac,
      false,
    )
    if (c.detail) c.line(front(-wa, a), front(wa, a), z - 0.035, z + 0.008, 0.052, C.silver)
  }
  c.solid(
    [front(-width / 2, 0), front(width / 2, 0), front(width / 2, 2.18), front(-width / 2, 2.18)],
    0.03,
    level,
    0xbfb9aa,
    'stone',
    0xcac5b5,
    false,
  )
  const wall = new Wall(c, front(-6.04, 0.385), front(6.04, 0.385))
  wall.trim(0.13, 11.94, level - 0.027, 4.56, -0.33, 0.134, 0x646e71)
  for (let i = 0; i < 8; i++) {
    const x = 0.31 + i * 1.43
    ribbonGlass(wall, x, x + 1.4, level + 0.017, 2.67, 1, i + 14, 0.194)
    wall.trim(x - 0.039, x + 0.032, level, 4.26, 0.124, 0.301, 0xb8c0c0)
    if (c.detail && i > 0 && i < 7) {
      const k = x + (i % 2 ? 0.17 : 1.15)
      wall.trim(k - 0.022, k + 0.022, 1.78, 2.58, 0.224, 0.31, 0xd7d7cf)
    }
  }
  wall.trim(0.18, 11.91, 3.707, 3.806, 0.125, 0.297, 0xa3b2b4)
  wall.trim(0.11, 11.95, 4.22, 4.62, 0.086, 0.33, 0xafb5b1)
  // Glazed entry canopy and the slim stainless ties above it.
  const slab = [front(-6.74, 0.25), front(6.74, 0.25), front(6.74, 3.12), front(-6.74, 3.12)]
  c.solid(slab, 4.383, 4.517, 0x93aab2, 'metal', 0x82a3ad)
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.29
    c.line(front(x, 0.19), front(x, 3.26), 4.324, 4.573, 0.105, 0x90999c)
    if (c.detail && i % 2 === 0) {
      const [a, z] = front(x, 0.48),
        [b, v] = front(x, 2.97)
      c.beam([a, 5.81, z], [b, 4.55, v], 0.039, 0.039, trim)
      c.cylinder(front(x, 2.42), 0.106, 4.288, 4.338, 0xffead6, 'lamp', 8)
    }
  }
  c.line(front(-6.89, 3.19), front(6.89, 3.19), 4.317, 4.587, 0.133, 0xb3bebf)
  c.line(front(-3.45, 3.21), front(3.45, 3.21), 4.61, 5.64, 0.15, 0xdad8cc, 'stone')
  c.label(front(-2.82, 3.304), front(2.82, 3.304), 4.733, 5.513, '行政办公楼', 0x754640, false, true)
  for (const sign of [-1, 1]) {
    const low = front(sign * 7.61, 4.22),
      hi = front(sign * 6.83, 2.142),
      mid = front(sign * 6.83, 0.67)
    c.beam([low[0], 1.19, low[1]], [hi[0], 1.96, hi[1]], 0.065, 0.065, C.rail)
    c.beam([mid[0], 1.96, mid[1]], [hi[0], 1.96, hi[1]], 0.065, 0.065, C.rail)
    for (let i = 0; i < 4; i++)
      c.cylinder(mix(hi, low, i / 3), 0.035, level - i * 0.25, 1.97 - i * 0.26, trim, 'metal', 6)
    c.cylinder(mid, 0.035, level, 1.973, trim, 'metal', 6)
    const [x, z] = front(sign * 5.72, 1.02)
    c.cylinder([x, z], 0.175, level, 4.418, 0xb7bec0, 'metal', c.detail ? 16 : 8)
  }
}

function northOffice(c: Craft, arc: Ring) {
  for (let j = 0; j < arc.length - 1; j++) {
    const w = new Wall(c, arc[j], arc[j + 1]),
      L = w.length
    const towerEnd = j < 5,
      corner = j >= arc.length - 3
    if (towerEnd || corner) {
      w.trim(0, L, 0.12, TOP + 0.41, -0.012, 0.054, towerEnd ? office : wall, 'stone')
      if (j === 2)
        for (let i = 0; i < 12; i++) {
          ribbonGlass(w, 0.19, L - 0.19, floor[i] + 1.13, 1.55, 1, i, 0.098)
        }
      continue
    }
    // The north edge is a continuous bow. The 2023 ECNU graduation photo shows
    // warm-white panels, narrow horizontal openings, and a sand-coloured end core.
    const fcore = j < 8
    for (let i = 0; i < 12; i++) {
      const y = floor[i],
        h = floor[i + 1] - y
      const base = fcore ? 0.38 : i < 3 ? 0.96 : 1.02
      const cut = fcore ? h - 0.62 : i < 3 ? 2.01 : 1.686
      ribbonGlass(w, 0.002, L - 0.002, y + base, cut, 2, 5 * i + j, 0.091)
      w.trim(0, L, y + 0.009, y + base - 0.1, 0.009, 0.154, fcore ? C.pale : wall, 'stone')
      w.trim(0, L, y + base + cut + 0.08, y + h + 0.01, 0.014, 0.141, wall, 'stone')
      if (c.detail && j % 3 === 0) {
        w.trim(0, 0.011, y + 0.04, y + base - 0.11, 0.14, 0.161, 0xbebfbb)
        w.trim(0, 0.011, y + base + cut + 0.1, y + h, 0.13, 0.156, 0xb6bcb8)
      }
    }
  }
}
function westOfWing(c: Craft, a: P, b: P) {
  const w = new Wall(c, a, b),
    L = w.length
  for (let i = 0; i < 3; i++) {
    const y = floor[i]
    ribbonGlass(w, 0.47, L - 0.51, y + 0.463, 3.23, 29, i * 8, 0.147)
    w.trim(0.01, L - 0.04, y + 0.062, y + 0.43, 0, 0.446, 0xc8bdab, 'stone')
  }
  for (let j = 0; j < 9; j++) {
    const x = 0.37 + (j * (L - 0.74)) / 8
    w.trim(x - 0.185, x + 0.185, 0.12, WING, 0.062, 0.49, 0xe4ded0, 'stone')
  }
  // The west-facing secondary lobby is reached from the ring's inner path.
  w.trim(12.42, 24.11, 0.15, 4.1, 0.16, 0.34, 0x617381, 'glass')
  for (let j = 0; j <= 7; j++) w.trim(12.36 + 1.68 * j, 12.44 + 1.68 * j, 0.11, 4.08, 0.335, 0.432, trim)
  w.box(11.1, 25.5, 4.14, 4.314, 0.17, 3.26, 0x91a7a9, 'metal')
  for (let j = 0; j < 8; j++)
    w.box(11.11 + j * 2.03, 11.19 + j * 2.03, 4.07, 4.359, 0.1, 3.33, trim, 'metal')
  for (let j = 0; j < 4; j++) {
    const h = 0.26 + j * 0.165
    c.box(151.93 + 0.205 * j, 552.41, 3.34 - 0.41 * j, 11.95, 0.001, h, 0xbcb8aa)
  }
}
function meetingWing(c: Craft, arc: Ring) {
  for (let i = 0; i < arc.length - 1; i++) {
    const w = new Wall(c, arc[i], arc[i + 1]),
      L = w.length
    const end = i === 0 || i === arc.length - 2
    for (let j = 0; j < 3; j++) {
      const y = floor[j],
        rise = floor[j + 1] - y
      w.trim(0, L, y + 0.003, y + 0.66, 0.008, 0.21, j === 0 ? 0xc9b28d : C.pale, 'stone')
      if (!end) ribbonGlass(w, 0, L, y + 0.748, rise - 1.42, 2, i + 9 * j, 0.092)
      w.trim(0, L, y + rise - 0.62, y + rise + 0.006, -0.01, 0.394, 0xded9cc, 'stone')
      w.trim(0, L, y + rise - 0.652, y + rise - 0.543, 0.046, 0.413, trim)
      if (c.detail && i % 4 === 0) w.trim(0, 0.075, y + 0.636, y + rise - 0.58, 0, 0.226, 0xc8cac2)
    }
  }
}

function technicalRoof(c: Craft, shape: ReturnType<typeof plan>) {
  roofEdge(c, shape.tower, TOP, 0.54)
  roofEdge(c, shape.wing, WING, 0.41)
  // A lightly framed parapet on the south, with clear openings between uprights.
  for (const x of [115.17, 121.29, 127.41, 133.53, 139.65, 145.77, 151.89]) {
    const z = 531.28 - (x - 130.14) * 0.012
    c.box(x, z, 0.52, 0.72, TOP, 46.98, 0xd9d7cc, 'stone', ENTRY_SLOPE)
  }
  c.box(133.53, 531.239, 37.38, 0.88, 46.55, 47.174, 0xe2ded3, 'stone', ENTRY_SLOPE)
  c.box(133.53, 531.239, 37.44, 0.982, 47.174, HEIGHT, 0xbec4bf, 'metal', ENTRY_SLOPE)
  // Opaque north-east core and roof plant, kept within the surveyed arc.
  c.box(148.39, 516.27, 8.67, 8.77, 43.82, 47.04, 0xc3b39e)
  c.box(148.39, 516.27, 8.97, 9.05, 47.04, 47.2, 0x939b98, 'metal')
  for (let k = 0; k < 3; k++)
    c.box(145.22 + 1.12 * k, 520.695, 0.81, 0.102, 44.49, 46.11, 0x50636e, 'glass')
  c.box(129.51, 520.73, 20.64, 5.86, 43.89, 44.266, 0x6e7a7d, 'metal')
  for (let j = 0; j < 7; j++) {
    const x = 121.09 + 2.76 * j,
      z = 520.68
    c.box(x, z, 2.34, 4.42, 44.24, 45.61, 0xa8aeaa, 'metal')
    c.box(x, z, 2.43, 4.49, 45.57, 45.72, 0xd2d3c8, 'metal')
    for (const d of [-1, 1]) {
      const p: P = [x, z + d * 1.04]
      c.cylinder(p, 0.81, 45.721, 45.75, 0x566266, 'metal', c.detail ? 18 : 8)
      if (c.detail) {
        c.cylinder(p, 0.24, 45.742, 45.816, C.silver, 'metal', 9)
        for (let l = -3; l <= 3; l++)
          c.box(x + l * 0.192, p[1], 0.026, 1.45, 45.764, 45.824, 0xa0aca9, 'metal')
      }
    }
  }
  c.line([128.34, 526.21], [148.4, 526.21], 44.018, 44.93, 1.33, 0xa4adaa)
  c.line([148.27, 526.2], [148.27, 521.13], 44.03, 44.93, 1.32, C.silver)
  if (c.detail)
    for (let i = 0; i < 13; i++)
      c.box(129.6 + i * 1.431, 526.21, 0.071, 1.354, 44.91, 44.971, 0x6e7e81, 'metal')
  // Low-wing service seams terminate against its curved parapet.
  for (let i = 0; i < 6; i++) {
    const z = 536.11 + 6.1 * i,
      limit = 141.0 + Math.sqrt(Math.max(1, 35.48 ** 2 - (z - 543.89) ** 2))
    if (limit > 154) c.line([153.81, z], [limit, z], 12.32, 12.379, 0.104, 0xadb6af)
  }
  // The long, narrow blue rooflight runs along the inside of the lower arc.
  c.box(155.06, 552.69, 2.39, 34.19, 12.305, 12.635, 0x9da6a4, 'metal')
  c.box(155.06, 552.69, 2.22, 34.06, 12.634, 12.743, skylight, 'metal')
  for (let i = 0; i <= 12; i++)
    c.box(155.06, 535.74 + 2.82 * i, 2.29, 0.07, 12.74, 12.82, 0xbec9c3, 'metal')
}

export function buildTower(c: Craft, place: Building) {
  const s = plan(place)
  c.solid(s.shell, -0.12, 0.43, 0xaaa598, 'stone', 0x989988, false)
  c.solid(s.tower, 0.401, TOP, wall, 'stone', 0xb5b7ac, false)
  c.solid(s.wing, 0.398, WING, side, 'stone', 0xb9bbae, false)
  southOffice(c, s.west, s.elbow)
  northOffice(c, s.high)
  meetingWing(c, [...s.low, s.joint])
  westOfWing(c, s.elbow, s.south)
  // Reverse the shared edge for the tower above the lower wing.
  const x = new Wall(c, s.elbow, s.joint)
  for (let k = 3; k < 12; k++) {
    const y = floor[k]
    ribbonGlass(x, 1.51, x.length - 6.63, y + 0.97, 1.82, 10, k + 1, 0.078)
    ribbonGlass(x, x.length - 4.53, x.length - 3.05, y + 1.05, 1.63, 1, k + 1, 0.078)
  }
  x.trim(x.length - 6.43, x.length - 0.01, WING, TOP + 0.2, 0, 0.04, office, 'stone')
  x.trim(0, 0.88, WING, TOP + 0.4, 0, 0.255, C.white, 'stone')
  technicalRoof(c, s)
  entrance(c)
}
