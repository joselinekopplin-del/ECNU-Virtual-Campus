/**
 * Student activity centre, Minhang. The two riverside wings, terraced roof
 * garden, inner walk, elevated link and auditorium are distinct structures.
 * Local s follows the long west facade northwards. t points into the court.
 */
import { Craft, Wall, PALETTE as C, tone, v3 } from './craft.ts'
import type { V } from './craft.ts'
import { angleOf, circle, mix, mul, normal, plus, sub, unionPlan, unit } from './plan.ts'
import type { P, Ring } from './plan.ts'
import { curtain, entryDoors, handrail, roofCoping, seams, stair } from './details.ts'

type Plan = ReturnType<typeof unionPlan>
type Surface = (s: number, t: number) => P
const EAST = 0xc8aba0
const WALL = 0xd1c3ab
const CREAM = 0xe4e0d3
const WHITE = 0xd7d7d0
const EDGE = 0xb5bcbd
const DARK = 0x344d52
const GLASS = 0x527581
const DS = 0x52676a
const TERRACE = 0xc7c6bc
const SOIL = 0x696245
const TURF = 0x557843
const REED = 0xb6a566
const HEDGE = 0x798442
const BRONZE = 0x9b5b45
const WOOD = 0xab6047
const H = 13.09
const BASE = 0.353
const STOREY = (H - BASE - 0.888) / 3
const S_RAMP = 72.596
const UP: V = [0, 1, 0]
const TAU = 2 * Math.PI

function edgeColumns(c: Craft, a: P, b: P, n: number, lo: number, hi: number, radius: number, end = true) {
  for (let i = 0; i <= (end ? n : n - 1); i++) {
    const x = mix(a, b, i / n)
    c.cylinder(x, radius, lo, hi, 0xbec3c1, 'metal', c.detail ? 16 : 7, false)
    if (c.detail) {
      for (let k = 1; k < 4; k++) {
        const y = lo + ((hi - lo) * k) / 4
        c.cylinder(x, radius + 0.008, y, y + 0.032, 0x8c9799, 'metal', 16, false)
      }
      c.cylinder(x, radius + 0.053, lo, lo + 0.179, 0x939b9c, 'metal', 16)
    }
  }
}

function readingRoom(w: Wall) {
  const c = w.c,
    L = w.length
  w.panel(0, L, 0.08, H - 0.42, 0.012, EAST, 'stone', 0.85, 1)
  const n = Math.max(2, Math.round(L / 4.123)),
    dx = L / n
  const plinth = 2.584
  for (let i = 0; i < n; i++) {
    const l = dx * i
    const x = l + dx * 0.524
    const width = dx * 0.43
    w.panel(x - width / 2 - 0.097, x + width / 2 + 0.097, 0.184, plinth, 0.03, 0x818784, 'metal')
    if (c.detail)
      for (let j = 0; j < 9; j++) {
        const u = x - width / 2 + (j * width) / 8
        w.panel(u - 0.021, u + 0.021, 0.22, plinth - 0.026, 0.063, 0xa3a59e, 'metal')
      }
    for (let j = 0; j < 3; j++) {
      const dy = (H - 0.722 - plinth) / 3
      const y = plinth + j * dy
      const a = x - width / 2,
        b = x + width / 2
      w.panel(a - 0.102, b + 0.102, y + 0.132, y + dy - 0.171, 0.042, CREAM)
      w.panel(a, b, y + 0.246, y + dy - 0.263, 0.065, DARK, 'metal')
      w.panel(
        a + 0.073,
        b - 0.071,
        y + 0.303,
        y + dy - 0.371,
        0.085,
        0x5f8084,
        (j + i) % 4 ? 'glass' : 'metal',
        0.63,
        1.14,
      )
      w.panel(x - 0.037, x + 0.037, y + 0.253, y + dy - 0.238, 0.103, EDGE, 'metal')
      if (c.detail) {
        w.panel(a, b, y + 0.722, y + 0.777, 0.106, C.silver, 'metal')
        w.trim(a - 0.113, a - 0.047, y + 0.088, y + dy - 0.077, 0.017, 0.217, WHITE, 'stone')
        w.trim(a - 0.132, b + 0.113, y + 0.033, y + 0.166, 0.025, 0.214, WHITE, 'stone')
      }
    }
  }
  for (let j = 0; j <= 3; j++) {
    const y = plinth + ((H - 0.722 - plinth) * j) / 3
    w.trim(0, L, y - 0.082, y + 0.123, 0.019, 0.179, CREAM, 'stone')
  }
}

function longWindows(w: Wall, ground = true) {
  const c = w.c,
    L = w.length,
    n = Math.max(1, Math.round(L / 4.16)),
    dx = L / n
  for (let j = 0; j < 3; j++) {
    const y = BASE + STOREY * j
    if (!ground && j === 0) continue
    w.trim(0, L, y, y + 0.256, 0.013, 0.196, CREAM, 'stone')
    for (let i = 0; i < n; i++) {
      const x = i * dx
      const deep = (i + j * 2) % 5 === 2
      if (deep) {
        w.panel(x, x + dx, y + 0.256, y + STOREY, 0.055, 0x988575, 'stone', 0.59, 0.99)
        w.panel(x + dx * 0.25, x + dx * 0.751, y + 0.27, y + STOREY - 0.087, 0.085, 0x604f43, 'metal')
        if (c.detail) {
          const u = w.p(x + 0.13, 0.198),
            v = w.p(x + dx - 0.124, 0.198)
          handrail(c, u, v, y + 0.261, y + 0.261, 1.015, 2.22, C.silver, 2)
          w.box(x + dx * 0.632, x + dx * 0.919, y + 0.293, y + 1.203, 0.089, 0.293, 0xb8b9b4, 'metal')
          w.panel(x + dx * 0.687, x + dx * 0.863, y + 0.41, y + 1.065, 0.309, 0x848985, 'metal')
        }
      } else {
        w.panel(x, x + dx, y + 0.255, y + STOREY, 0.034, 0x778c90, 'metal', 0.66, 1)
        const panes = c.detail ? 3 : 2
        for (let k = 0; k < panes; k++) {
          const a = x + (dx * k) / panes,
            b = x + (dx * (k + 1)) / panes
          const col = tone(0x678f97, 0.906 + ((i * 7 + j * 5 + k * 3) % 7) * 0.028)
          w.panel(
            a + 0.055,
            b - 0.057,
            y + 0.296,
            y + STOREY - 0.047,
            0.055,
            col,
            (i + k + j) % 4 ? 'glass' : 'metal',
            0.814,
            1.15,
          )
          if (c.detail) {
            w.trim(a - 0.035, a + 0.039, y + 0.256, y + STOREY - 0.018, 0.019, 0.166, 0xa0b6b6)
            w.panel(a, b, y + 2.78, y + 2.839, 0.116, 0x729393, 'metal')
          }
        }
      }
    }
    w.trim(0, L, y + STOREY - 0.063, y + STOREY + 0.041, 0.021, 0.201, CREAM, 'stone')
  }
}

function facades(c: Craft, pn: Plan) {
  const { p, roof } = pn
  const Q = roof(2.156, 3.53)
  const front: Ring = [Q, [9.296, 41.04], [9.296, 44.289], [39.55, 44.289], p[1], p[2]]
  const long: Ring = [
    Q,
    p[2],
    p[3],
    p[16],
    p[17],
    p[20],
    roof(S_RAMP, 0.631),
    roof(21, 0.631),
    roof(21, 3.53),
  ]
  const plant: Ring = [p[17], p[18], p[19], p[20]]
  c.solid(front, -0.09, H - 0.758, EAST, 'stone', WHITE)
  c.solid(long, -0.091, H - 0.764, WALL, 'stone', WHITE)
  c.solid(plant, -0.079, H - 0.094, 0xb4a58e, 'stone', TERRACE)
  const roofRing: Ring = [p[23], p[0], p[1], p[2], p[3], p[16], p[17], p[20], roof(S_RAMP, 0)]
  c.solid(roofRing, H - 0.862, H - 0.395, 0xc5c6bf, 'stone', TERRACE)
  c.solid(roofRing, H - 0.395, H, WHITE, 'stone', TERRACE, false)
  c.edge(roofRing, (a, b, i) => {
    if (i === 7) return
    const w = new Wall(c, a, b)
    w.trim(0, w.length, H - 0.724, H - 0.576, 0.006, 0.162, C.silver)
    w.trim(0, w.length, H - 0.344, H - 0.241, 0.012, 0.242, CREAM, 'stone')
    w.trim(0, w.length, H - 0.164, H + 0.037, 0.007, 0.145, EDGE)
    handrail(c, a, b, H, H, 1.024, 1.716, 0x7f8e8e, 2, i !== 8)
  })
  const frontGlass = new Wall(c, front[0], front[1])
  curtain(frontGlass, 0.207, H - 0.738, 3, {
    glass: 0x466c73,
    frame: 0x374e52,
    accent: 0x729498,
    bay: 2.313,
    spandrel: 0x455c5d,
    ledge: 0.066,
  })
  const l = frontGlass.length
  entryDoors(frontGlass, l * 0.457, 8.39, 0.173, 3.124, 0.234, 8, 0x7c8888)
  frontGlass.trim(l * 0.273, l * 0.655, 3.465, 3.937, 0.077, 0.282, 0x475958)
  frontGlass.label(l * 0.332, l * 0.601, 3.504, 3.916, 0.317, '大学生活动中心', 0xe5ddcc, false, true)
  edgeColumns(c, [-20.03, 43.55], [1.017, 43.55], 4, 0.08, H - 0.819, 0.485)
  // The curved glazed volume sits inside the last bay of the entrance portico.
  const drum: P = [5.163, 41.112],
    N = c.detail ? 26 : 13
  const shell = circle(drum, 2.752, N)
  c.solid(shell, 0.074, H - 0.909, 0x548188, 'metal')
  c.edge(shell, (a, b) => {
    if ((a[1] + b[1]) / 2 < 40.9) return
    curtain(new Wall(c, a, b), 0.21, H - 0.909, 3, {
      count: 1,
      glass: 0x689194,
      frame: 0x486c72,
      accent: 0x96acae,
      spandrel: 0x95a4a1,
      noRibs: true,
    })
  })
  for (const j of [1, 2]) {
    c.cylinder(
      drum,
      2.814,
      0.227 + j * STOREY - 0.067,
      0.227 + j * STOREY + 0.072,
      C.pale,
      'metal',
      N,
      false,
    )
  }
  readingRoom(new Wall(c, front[2], front[3]))
  readingRoom(new Wall(c, front[3], front[4]))
  readingRoom(new Wall(c, front[4], front[5]))
  const sideGlass = new Wall(c, long[7], long[8])
  curtain(new Wall(c, long[8], long[0]), 0.341, H - 0.892, 3, {
    bay: 2.238,
    glass: 0x547a7f,
    frame: 0x476068,
    spandrel: 0x587b80,
  })
  curtain(sideGlass, 0.26, H - 0.858, 3, { bay: 1.35, glass: GLASS, frame: DARK, spandrel: 0x5c7476 })
  longWindows(new Wall(c, long[6], long[7]))
  const frontRoom = new Wall(c, roof(21, 0.911), roof(9.17, 0.911))
  frontRoom.box(0, frontRoom.length, 5.95, H - 0.852, -2.672, 0.039, WALL)
  frontRoom.trim(0, frontRoom.length, 5.91, 6.105, -0.057, 0.2, CREAM, 'stone')
  curtain(frontRoom, 6.21, H - 1.794, 1, {
    bay: 1.775,
    z: 0.102,
    glass: 0x66878d,
    frame: C.rail,
    spandrel: 0x829999,
    accent: C.pale,
    noRibs: true,
  })
  const pier = new Wall(c, roof(9.22, 0.91), roof(9.22, 3.55))
  for (let j = 0; j < 3; j++) {
    const x = 0.309 + j * 0.664
    pier.panel(x, x + 0.279, 8.827, 10.719, 0.074, 0x475557, 'metal')
  }
  edgeColumns(c, roof(3.213, 0.694), roof(15.317, 0.694), 2, 0.052, H - 0.873, 0.473)
  edgeColumns(c, roof(19.811, 1.197), roof(21.35, 1.197), 1, 0.075, 5.957, 0.35, false)
  // Court elevations and the rectangular service bay at the top of the stairs.
  const w1 = new Wall(c, p[3], p[16])
  curtain(w1, 0.288, H - 0.895, 3, { glass: 0x667d83, frame: 0x56676b, bay: 3.472, accent: C.pale })
  const w2 = new Wall(c, p[18], p[19])
  longWindows(w2)
  for (const [i, j] of [
    [17, 18],
    [19, 20],
  ]) {
    const w = new Wall(c, p[i], p[j])
    curtain(w, 0.641, H - 0.843, 3, { glass: 0x5d747c, frame: 0x53666b, bay: 2.927, accent: C.pale })
  }
  roofCoping(c, plant, H - 0.094, 0.329, 0.216, C.pale, WHITE)
  // A small projecting reading box toward the quiet side of the court.
  const bay = [roof(18.12, 16.42), roof(18.12, 23.1), roof(29.42, 23.1), roof(29.42, 16.554)] as Ring
  c.solid(bay, 3.724, H - 0.089, 0xbdaf98, 'stone', 0xbdb7a9)
  curtain(new Wall(c, bay[1], bay[2]), 3.931, H - 0.653, 2, { glass: 0x486770, frame: 0x455d60, bay: 2.21 })
  c.cylinder(roof(19.213, 22.312), 0.258, 0.017, 3.754, C.pale, 'stone', 10)
  c.cylinder(roof(28.365, 22.312), 0.258, 0.017, 3.754, C.pale, 'stone', 10)
  // The short bar returns behind the atrium.
  const corner = new Wall(c, p[2], p[3])
  curtain(corner, 0.351, H - 0.881, 3, { bay: 2.213, glass: 0x5e777b, frame: DS })
}

function patch(
  c: Craft,
  f: Surface,
  s0: number,
  s1: number,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  col: number,
  top = col,
) {
  const loop = [f(s0, t0), f(s1, t0), f(s1, t1), f(s0, t1)]
  c.walls(loop, y0, y1, col, 'stone')
  c.face(
    loop.map(p => v3(p, y1)),
    top,
    'stone',
    UP,
  )
}

function island(
  c: Craft,
  f: Surface,
  x: number,
  z: number,
  rx: number,
  rz: number,
  y: number,
  col: number,
  phase: number,
) {
  // Low curving planted ribbons, following the outlines visible overhead.
  const n = c.detail ? 24 : 10
  const spot = (i: number, k: number): P => {
    const a = (TAU * i) / n
    const m = 0.93 + 0.061 * Math.sin(3 * a + phase) + 0.089 * Math.sin(4 * a + phase)
    return f(
      x + rx * k * (m * Math.cos(a) + 0.079 * Math.sin(a)),
      z + rz * k * (m * Math.sin(a) + 0.16 * Math.cos(2 * a + phase)),
    )
  }
  const center = v3(f(x, z), y + 0.242)
  for (let i = 0; i < n; i++) {
    const a = spot(i, 1),
      b = spot(i + 1, 1),
      d = spot(i, 0.86),
      e = spot(i + 1, 0.86)
    c.face(
      [v3(a, y + 0.013), v3(b, y + 0.013), v3(e, y + 0.169), v3(d, y + 0.169)],
      tone(col, 0.795),
      'stone',
      UP,
    )
    c.face(
      [v3(d, y + 0.169), v3(e, y + 0.169), center],
      tone(col, 0.965 + 0.043 * Math.sin(i * 0.759)),
      'stone',
      UP,
    )
  }
  if (c.detail && rx > 1.138) {
    for (let i = 0; i < 22; i++) {
      const a = spot(i * 7, 0.682),
        b = spot(i * 7 + 0.36, 0.79)
      const up = v3(mix(a, b, 0.51), y + 0.271 + Math.sin(i * 0.836) * 0.045)
      c.face([v3(a, y + 0.157), v3(b, y + 0.184), up], tone(col, 1.17), 'stone', UP)
    }
  }
}
function turf(c: Craft, f: Surface, a: number, b: number, l: number, r: number, y: number, shade = TURF) {
  patch(c, f, a, b, l, r, y, y + 0.317, CREAM)
  patch(c, f, a + 0.16, b - 0.16, l + 0.16, r - 0.16, y + 0.317, y + 0.364, SOIL, shade)
}
function deck(c: Craft, f: Surface, a: number, b: number, l: number, r: number, y: number) {
  patch(c, f, a, b, l, r, y, y + 0.097, 0x8c5943, BRONZE)
  if (!c.detail) return
  for (let s = a + 0.234; s < b; s += 0.207) c.panel(f(s, l), f(s, r), y + 0.093, y + 0.102, 0x683b2d)
}
function picnic(c: Craft, f: Surface, x: number, z: number, y: number, rotate = false) {
  const map: Surface = rotate ? (a, b) => f(x - b, z + a) : (a, b) => f(x + a, z + b)
  patch(c, map, -1.46, 1.46, -0.59, 0.59, y + 0.684, y + 0.79, 0x8d4934, WOOD)
  for (const side of [-1, 1]) {
    patch(
      c,
      map,
      -1.339,
      1.339,
      side * 0.979 - 0.185,
      side * 0.979 + 0.185,
      y + 0.337,
      y + 0.431,
      0x94523c,
      WOOD,
    )
    if (c.detail)
      for (const u of [-0.956, 0.956]) {
        patch(
          c,
          map,
          u - 0.066,
          u + 0.066,
          side * 0.96 - 0.071,
          side * 0.96 + 0.071,
          y,
          y + 0.341,
          0x696964,
        )
        patch(c, map, u - 0.111, u + 0.111, side * 0.46 - 0.08, side * 0.46 + 0.08, y, y + 0.694, 0x595e5b)
      }
  }
}
function gardens(c: Craft, pn: Plan) {
  const { p, roof: r } = pn
  const front: Surface = (s, t) => [p[23][0] + s, p[23][1] - t]
  // Low light pavers leave an unbroken walk between beds and perimeter rail.
  if (c.detail) {
    for (let s = 2.421; s < S_RAMP - 0.172; s += 1.013) {
      const stop = s < 9.14 ? s * 1.793 : 15.733
      c.face(
        [
          v3(r(s, 0.36), H + 0.006),
          v3(r(s, stop), H + 0.006),
          v3(r(s + 0.021, stop), H + 0.006),
          v3(r(s + 0.021, 0.36), H + 0.006),
        ],
        0xa1a29c,
        'stone',
        UP,
      )
    }
    for (let s = 2.613; s < 60.34; s += 1.019) {
      c.face(
        [
          v3(front(s, 0.374), H + 0.006),
          v3(front(s, 14.088), H + 0.006),
          v3(front(s + 0.021, 14.088), H + 0.006),
          v3(front(s + 0.021, 0.374), H + 0.006),
        ],
        0x9a9e9c,
        'stone',
        UP,
      )
    }
  }
  turf(c, r, 4.18, 26.923, 1.92, 9.97, H)
  turf(c, r, 11.11, 26.923, 9.93, 12.216, H, 0x526f3c)
  island(c, r, 10.418, 6.56, 4.615, 2.501, H + 0.364, 0x7e7947, 0.27)
  island(c, r, 19.12, 7.342, 6.623, 2.678, H + 0.365, 0xb09f6b, 1.014)
  island(c, r, 15.611, 4.957, 3.886, 1.068, H + 0.365, 0x8f8153, 0.682)
  patch(c, r, 12.778, 18.425, 1.446, 4.232, H + 0.369, H + 0.499, BRONZE, TERRACE)
  for (const s of [12.773, 18.236]) patch(c, r, s, s + 0.172, 1.718, 4.39, H + 0.491, H + 0.813, BRONZE)
  patch(c, r, 12.837, 18.433, 4.229, 4.397, H + 0.492, H + 0.828, BRONZE)
  turf(c, r, 28.741, 36.069, 2.168, 12.013, H, HEDGE)
  turf(c, r, 35.989, 40.906, 7.933, 12.178, H, 0x627943)
  deck(c, r, 35.617, 43.826, 1.986, 8.291, H)
  turf(c, r, 43.671, 57.438, 1.961, 11.781, H, 0x486b3b)
  island(c, r, 48.106, 6.298, 3.58, 2.492, H + 0.364, 0xaa8c5f, 0.701)
  island(c, r, 54.128, 8.438, 2.416, 1.728, H + 0.364, 0xb7ad78, 1.72)
  island(c, r, 51.077, 4.553, 2.91, 1.696, H + 0.364, 0x917e4b, 2.12)
  picnic(c, r, 40.156, 5.899, H + 0.097, true)
  turf(c, r, 62.128, 70.11, 3.312, 11.447, H)
  island(c, r, 65.189, 9.007, 1.974, 1.435, H + 0.364, REED, 0.449)
  // Roof at the rear service bay.
  turf(c, r, 55.147, 71.436, 20.377, 26.229, H - 0.092, 0x806f4a)
  island(c, r, 63.397, 23.075, 7.044, 2.064, H + 0.283, 0xaea067, 0.831)
  // Second arm of the L. The shape near the elbow shares the lawn transition.
  turf(c, front, 11.99, 35.372, 1.967, 9.982, H, 0x486635)
  island(c, front, 17.658, 4.931, 5.064, 1.767, H + 0.364, HEDGE, 2.757)
  island(c, front, 28.038, 6.053, 5.293, 2.82, H + 0.364, 0xb19a64, 1.913)
  turf(c, front, 22.867, 37.518, 10.606, 13.989, H, 0x8f8050)
  deck(c, front, 38.518, 54.263, 4.108, 14.114, H)
  picnic(c, front, 42.226, 8.306, H + 0.097, true)
  picnic(c, front, 50.27, 8.306, H + 0.097, true)
  turf(c, front, 36.223, 52.9, 1.601, 3.802, H, TURF)
  turf(c, front, 55.019, 59.387, 1.302, 14.821, H, 0xa69b68)
}
function stairs(c: Craft, pn: Plan) {
  const { p, roof, length } = pn
  const count = 76,
    delta = (length - S_RAMP) / count
  const h = (i: number) => H + ((0.138 - H) * i) / count
  const f: Surface = (u, v) => mix(roof(S_RAMP + u * delta, 0), mix(p[20], p[21], u / count), v / 17.139)
  const tread = (i: number, l: number, r: number) => {
    const hi = h(i),
      lo = h(i + 1)
    const a = f(i, l),
      b = f(i, r),
      d = f(i + 1, l),
      e = f(i + 1, r)
    c.face([v3(a, hi), v3(b, hi), v3(e, hi), v3(d, hi)], TERRACE, 'stone', UP)
    c.face([v3(d, hi), v3(e, hi), v3(e, lo), v3(d, lo)], 0xa7a59c, 'stone', v3(pn.d, 0))
  }
  // Continuous runs to either side of a stepped sequence of garden rooms.
  if (c.detail) {
    for (let i = 0; i < count; i++) {
      tread(i, 0, 3.594)
      tread(i, 11.831, 17.139)
      if (i < 3 || i >= 70) tread(i, 3.594, 11.831)
    }
  } else {
    for (const [l, r] of [
      [0, 3.594],
      [11.831, 17.139],
      [3.594, 11.831],
    ]) {
      c.face(
        [v3(f(0, l), H), v3(f(0, r), H), v3(f(count, r), h(count)), v3(f(count, l), h(count))],
        TERRACE,
        'stone',
        UP,
      )
    }
    for (let i = 1; i < count; i += 3) {
      c.panel(f(i, 0), f(i, 17.139), h(i), h(i) + 0.049, 0xa2a49d)
    }
  }
  for (const [u0, u1, green] of [
    [3, 16, 1],
    [16, 30, 0],
    [30, 44, 1],
    [44, 59, 0],
    [59, 70, 1],
  ]) {
    const y = h(u0)
    const body = [f(u0, 3.594), f(u0, 11.831), f(u1, 11.831), f(u1, 3.594)]
    c.walls(body, h(u1) - 0.139, y, WHITE)
    c.cap(body, y, WHITE)
    if (green) {
      turf(c, f, u0 + 0.315, u1 - 0.244, 3.897, 11.226, y, TURF)
    } else {
      deck(c, f, u0 + 0.419, u1 - 0.449, 3.885, 11.338, y)
      if (u0 === 16) {
        const pot = f((u0 + u1) / 2, 7.54)
        c.cylinder(pot, 1.541, y + 0.095, y + 0.627, 0x984f37, 'stone', c.detail ? 32 : 12)
        c.cylinder(pot, 1.386, y + 0.625, y + 0.787, 0x91933c, 'stone', c.detail ? 28 : 12)
      }
    }
    if (c.detail) {
      handrail(c, f(u1, 3.649), f(u1, 11.785), y, y, 0.839, 2.628, 0x707c78, 2)
      for (let i = u0 + 2; i < u1 - 1; i += 3) {
        const a = f(i, 11.896),
          b = f(i, 13.651)
        c.line(a, b, h(i) + 0.012, h(i) + 0.284, 0.385, 0xc3b8a5, 'stone')
        c.line(a, b, h(i) + 0.274, h(i) + 0.358, 0.446, WOOD, 'stone')
      }
    }
  }
  // The glazed river elevation tapers under the stepped roof instead of being
  // a prism with a ramp floating beside it.
  for (const end of [0, 17.139]) {
    const sign = end === 0 ? -1 : 1
    const out = mul(pn.inside, sign)
    const n = c.detail ? 25 : 12
    for (let j = 0; j < n; j++) {
      const u = (count * j) / n,
        v = (count * (j + 1)) / n
      const a = f(u, end),
        b = f(v, end)
      const heightA = h(u) - 0.045,
        heightB = h(v) - 0.045
      c.face(
        [v3(a, -0.048), v3(b, -0.048), v3(b, heightB), v3(a, heightA)],
        end === 0 ? tone(0x668e96, 0.958 + (j % 4) * 0.026) : WALL,
        end === 0 ? 'glass' : 'stone',
        v3(out, 0),
        [0.72, 0.72, 1.08, 1.08],
      )
      if (end === 0 && j % 6 === 3 && heightB > 2.014) {
        const t = heightB > 5.126 ? BASE + STOREY - 0.161 : heightB - 0.692
        c.panel(plus(b, out, 0.026), plus(a, out, 0.026), BASE, t, 0x76675a, 'metal')
        if (c.detail) {
          const l = plus(b, out, 0.187),
            r = plus(a, out, 0.187)
          handrail(c, l, r, BASE, BASE, 0.861, 1.895, C.pale, 2)
          c.box(...mix(l, r, 0.342), 0.546, 0.291, BASE, BASE + 0.648, 0xadb2ae, 'metal', angleOf(l, r))
        }
      }
      if (end === 0 && heightA > 0.711) {
        c.box(
          ...plus(a, out, 0.056),
          0.086,
          0.15,
          0.042,
          heightA - 0.142,
          0xb6caca,
          'metal',
          angleOf(a, b),
          false,
        )
      }
      for (const y of [BASE + STOREY, BASE + 2 * STOREY]) {
        if (heightA < y + 0.516) continue
        const t = Math.min(1, (heightA - y - 0.525) / (heightA - heightB))
        const aa = plus(a, out, 0.046),
          bb = plus(mix(a, b, t), out, 0.046)
        c.line(aa, bb, y - 0.187, y + 0.143, 0.209, WHITE, 'stone')
      }
    }
    c.beam(v3(f(0, end), H - 0.203), v3(f(count, end), h(count) - 0.203), 0.25, 0.717, CREAM, 'stone', true)
    const t = end === 0 ? 0.125 : 16.986
    handrail(c, f(0, t), f(count, t), H + 0.084, h(count) + 0.084, 1.021, 1.423, 0x72837e, 2)
  }
}

function theatre(c: Craft, pn: Plan) {
  const { p } = pn
  const shell = p.slice(4, 16)
  const top = 8.101
  c.solid(shell, -0.079, top, 0xd2b791, 'stone', 0xb9ada0)
  c.edge(shell, (a, b, i) => {
    const w = new Wall(c, a, b),
      L = w.length
    const front = i === 11,
      external = i >= 3 && i <= 6
    if (front || i === 10 || i === 1) {
      curtain(w, 0.36, top - 0.439, 2, {
        glass: 0x5d7983,
        frame: 0x364949,
        bay: 2.452,
        accent: C.silver,
        ledge: 0.147,
      })
      if (front) {
        entryDoors(w, L * 0.52, 6.211, 0.19, 3.061, 0.297, 6)
        w.box(L * 0.52 - 4.189, L * 0.52 + 4.189, 3.326, 3.514, -0.033, 1.623, C.silver, 'metal')
        entryDoors(w, 2.739, 3.792, 4.612, 2.802, 0.218, 4, EDGE)
      }
    } else if (external) {
      const n = Math.max(2, Math.round(L / 2.813)),
        dx = L / n
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * dx
        w.panel(x - 0.611, x + 0.611, 0.914, 6.796, 0.044, 0x875c47)
        w.panel(x - 0.491, x + 0.491, 1.049, 6.716, 0.093, 0x536c71, 'glass', 0.65, 1.093)
        w.trim(x - 0.087, x + 0.018, 1.012, 6.722, 0.061, 0.237, WHITE)
        w.trim(x - 0.686, x + 0.686, 3.921, 4.137, 0.036, 0.281, 0xe1c399, 'stone')
      }
      if (c.detail) seams(w, 0.458, top - 0.298, 0.016, 0xb19c80, 1.535, 0.989, 0.017)
    } else {
      const n = Math.max(1, Math.round(L / 4.064)),
        dx = L / n
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * dx
        w.panel(x - dx * 0.276, x + dx * 0.276, 1.382, 3.328, 0.033, 0x536b72, 'glass')
        if (i !== 2) w.panel(x - dx * 0.261, x + dx * 0.261, 5.994, 6.952, 0.046, 0x647279, 'metal')
      }
    }
    w.trim(0, L, top - 0.374, top - 0.099, 0.017, 0.247, CREAM, 'stone')
  })
  roofCoping(c, shell, top, 0.261, 0.227, 0xb3b1a5, 0xcab494)
  // The auditorium roof rises as a single chamfered wedge behind the flat ring.
  const upper: Ring = [
    [6.88, -24.41],
    [31.99, -26.794],
    [41.16, -19.685],
    [40.545, 4.73],
    [26.571, 5.96],
    [7.55, -8.154],
  ]
  const height = (v: P) => 9.081 + (v[0] - 6.88) * 0.129
  for (let i = 0; i < upper.length; i++) {
    const a = upper[i],
      b = upper[(i + 1) % upper.length]
    const out = mul(normal(unit(sub(b, a))), -1)
    c.face(
      [v3(a, top), v3(b, top), v3(b, height(b)), v3(a, height(a))],
      i === 4 ? 0xd6b087 : 0xcfa577,
      'stone',
      v3(out, 0),
      [0.711, 0.711, 1.02, 1.02],
    )
    c.beam(v3(a, height(a)), v3(b, height(b)), 0.201, 0.146, C.silver)
    if (i === 2 || i === 4) c.panel(b, a, top + 0.269, top + 0.933, 0x837a68, 'metal', 0.038)
  }
  for (let i = 1; i < upper.length - 1; i++)
    c.face(
      [upper[0], upper[i], upper[i + 1]].map(q => v3(q, height(q))),
      0xc6ad97,
      'stone',
      UP,
    )
  if (c.detail) {
    for (let i = 0; i < 12; i++) {
      const a = mix(upper[0], upper[1], 0.049 + i * 0.074)
      const b = mix(upper[5], upper[4], 0.031 + i * 0.079)
      c.beam(v3(a, height(a) + 0.006), v3(b, height(b) + 0.006), 0.044, 0.036, 0xad9e91)
    }
  }
  // Low upper light on the roof beside the auditorium.
  const upperLight: Ring = [
    [11.281, -10.25],
    [22.562, -10.25],
    [22.562, -8.731],
    [11.281, -8.731],
  ]
  c.face(
    upperLight.map(q => v3(q, height(q) + 0.089)),
    0x768c94,
    'metal',
    UP,
  )
  for (let j = 0; j < upperLight.length; j++) {
    const a = upperLight[j],
      b = upperLight[(j + 1) % 4]
    c.beam(v3(a, height(a) + 0.066), v3(b, height(b) + 0.066), 0.127, 0.157, EDGE)
  }
  if (c.detail) {
    for (let j = 0; j < 12; j++) {
      const x = 11.291 + j * 1.012
      const h = height([x, -9.61])
      c.line([x, -10.251], [x, -8.721], h + 0.027, h + 0.141, 0.079, C.silver)
    }
  }
  // Stepped access to the smaller roof deck.
  const lower = new Wall(c, [26.63, 11.42], [33.211, 11.211])
  stair(lower, top + 0.052, top + 1.127, 4.675, 7, 0xc3b09d, [0.05, lower.length - 0.083])
  lower.box(0, lower.length, top, top + 1.125, -5.112, 0, 0xc1a68d)
}

function court(c: Craft, pn: Plan) {
  const { p } = pn
  // The small courtyard is part of the mapped complex. Keep the original
  // navigation exclusion in the viewer and leave the open space visible above.
  const paving = [p[3], p[4], p[15], p[16]]
  c.solid(paving, -0.091, 0.192, 0xacafa3, 'stone', 0xbebdb4)
  const center: P = [-9.33, 1.056]
  c.cylinder(center, 8.159, 0.18, 0.212, 0x427667, 'stone', c.detail ? 44 : 24)
  const bands = [7.25, 5.667, 3.651, 1.58]
  for (const [i, r] of bands.entries()) {
    const h = 0.213 + i * 0.023
    c.cylinder(
      center,
      r,
      h,
      h + 0.012,
      i === bands.length - 1 ? 0x9d6350 : 0xd4b29d,
      'stone',
      c.detail ? 44 : 24,
      false,
    )
    c.cap(circle(center, r, c.detail ? 44 : 24), h + 0.012, i === bands.length - 1 ? 0xa85f50 : 0xdfb7a4)
    if (i < bands.length - 1)
      c.cap(circle(center, r - 0.221, c.detail ? 44 : 24), h + 0.018, i === 1 ? 0x43786c : 0x476f68)
  }
  // The elevated walkway connects to the theatre over the patterned paving.
  const bridge = new Wall(c, p[16], p[15])
  const L = bridge.length
  bridge.box(0, L, 3.883, 4.615, 0, 5.289, 0xc4b9a8)
  for (const v of [0.123, 5.194]) {
    handrail(c, bridge.p(0, v), bridge.p(L, v), 4.613, 4.613, 1.115, 1.761, 0x858f91, 4)
    c.line(bridge.p(0, v), bridge.p(L, v), 4.63, 4.757, 0.142, C.silver)
  }
  for (const u of [2.154, L - 4.68]) {
    c.box(...bridge.p(u, 2.685), 0.719, 3.784, 0.183, 3.89, C.concrete, 'stone', bridge.angle)
  }
  // Set back a small waiting strip under the bridge.
  if (c.detail) {
    for (const s of [9.9, 14.87, 19.8]) {
      bridge.box(s, s + 2.641, 0.247, 0.666, 0.43, 0.963, 0xa7a296)
      bridge.box(s - 0.035, s + 2.674, 0.667, 0.751, 0.386, 1.025, WOOD)
    }
  }
}

export function buildUnion(c: Craft) {
  const plan = unionPlan(c.ctx)
  facades(c, plan)
  stairs(c, plan)
  gardens(c, plan)
  theatre(c, plan)
  court(c, plan)
}
