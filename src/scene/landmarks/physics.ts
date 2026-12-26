/**
 * Physics complex on the south campus. Main linear block, wedge-shaped
 * riverside rooms and an open-court research annex are separate masses.
 * The position of each junction is tied to the OSM vertex set.
 */
import { PALETTE as C, Craft, Wall, tone } from './craft.ts'
import { angleOf, physicsPlan } from './plan.ts'
import type { P } from './plan.ts'
import { curtain, entryDoors, plantRoom, roofCoping, seams, stair, vent } from './details.ts'

type Plan = ReturnType<typeof physicsPlan>
const FACIA = 0xdad8ce
const BASE = 0xa5a29b
const REVEAL = 0x989c99
const PREFAB = 0xc6c8c4
const SKY = 0x678592
const SILL = 0xb0b8b8
const WINDOW = 0x414e54
const DARK = 0x303d42
const Y = 0.88
const PITCH = 3.84
const TOP = Y + 4 * PITCH

/** Band of paired lab lights installed behind a continuous white return. */
function strip(
  w: Wall,
  start: number,
  end: number,
  sill: number,
  h: number,
  bay: number,
  continuous = false,
  z = 0.024,
  shading = false,
) {
  const c = w.c
  if (end - start < 1.18) return
  const n = Math.max(1, Math.round((end - start) / bay))
  const length = (end - start) / n
  const gap = continuous ? 0.094 : Math.min(0.58, length * 0.165)
  const y0 = sill,
    y1 = sill + h
  if (continuous) w.panel(start - 0.05, end + 0.05, y0 - 0.07, y1 + 0.07, z, WINDOW, 'metal')
  const k = Math.floor(sill * 10)
  for (let i = 0; i < n; i++) {
    const l = start + i * length + gap / 2,
      r = start + (i + 1) * length - gap / 2
    const gain = 0.87 + ((k + i * 5) % 6) * 0.041
    const glass = tone(SKY, gain)
    if (!continuous && c.detail) w.panel(l - 0.079, r + 0.079, y0 - 0.061, y1 + 0.061, z, WINDOW, 'metal')
    w.panel(
      l + 0.024,
      r - 0.024,
      y0 + 0.026,
      y1 - 0.026,
      z + 0.022,
      glass,
      (i * 3 + k) % 5 === 2 ? 'metal' : 'glass',
      0.7,
      1.14,
    )
    if (c.detail) {
      w.panel(l, r, y0 + h * 0.71, y0 + h * 0.71 + 0.042, z + 0.053, WINDOW, 'metal')
      const pieces = length > 3.1 ? 3 : 2
      for (let j = 1; j < pieces; ++j) {
        const x = l + ((r - l) * j) / pieces
        w.panel(x - 0.023, x + 0.023, y0, y1, z + 0.069, WINDOW, 'metal')
      }
      if ((i * 11 + k) % 7 === 1) {
        w.panel(
          l + 0.031,
          l + (r - l) / pieces - 0.03,
          y0 + 0.075,
          y0 + h * 0.69,
          z + 0.043,
          tone(glass, 0.65),
          'metal',
        )
      }
      if (!continuous) {
        w.trim(l - 0.121, l - 0.056, y0 - 0.11, y1 + 0.09, z - 0.002, z + 0.086, C.pale)
        w.trim(l - 0.106, r + 0.106, y0 - 0.124, y0 - 0.028, z + 0.008, z + 0.202, SILL)
      }
    }
  }
  if (continuous) {
    w.trim(start - 0.085, end + 0.085, y0 - 0.166, y0 - 0.046, z - 0.01, z + 0.185, SILL)
  }
  if (shading) {
    w.trim(start - 0.138, end + 0.138, y1 + 0.095, y1 + 0.318, -0.02, 0.436, FACIA, 'stone')
    if (c.detail) {
      w.trim(start - 0.138, end + 0.138, y1 + 0.042, y1 + 0.108, -0.01, 0.382, REVEAL)
      if (continuous) {
        for (let i = 0; i < n; i += 2) {
          const x = start + i * length
          w.trim(x - 0.054, x + 0.054, y0, y1 + 0.08, z + 0.039, z + 0.247, C.silver)
        }
      }
    }
  }
}

function hall(c: Craft, p: Plan) {
  const body = p.hall,
    ring = p.p
  c.solid(body, -0.15, TOP, FACIA, 'stone', 0xa1a397)
  c.edge(body, (a, b, i) => {
    const w = new Wall(c, a, b),
      L = w.length
    if (i === 7 || i === 2 || i === 9) return
    w.trim(0, L, -0.09, Y - 0.17, -0.006, 0.064, BASE, 'stone')
    w.trim(0, L, TOP - 0.313, TOP - 0.12, -0.014, 0.201, 0xe7e5da, 'stone')
    if (i === 0 || i === 4) {
      // Ends are markedly more solid than the two long elevations.
      const u = L * 0.38
      w.panel(u - 1.17, u + 1.17, 1.55, TOP - 0.83, 0.043, REVEAL)
      for (let j = 0; j < 4; ++j) {
        const y = Y + j * PITCH + 0.53
        w.panel(u - 0.794, u + 0.794, y, y + 2.8, 0.083, 0x5b7883, 'glass', 0.67, 1.13)
        w.panel(u - 0.031, u + 0.031, y, y + 2.8, 0.112, WINDOW, 'metal')
      }
      strip(w, L * 0.62, L * 0.89, 3.331, 0.681, 3.45, true)
      strip(w, L * 0.62, L * 0.89, 11.014, 0.681, 3.45, true)
      if (c.detail) seams(w, 0.97, TOP - 0.35, 0.016, 0xbebdb5, 1.94, 0.996, 0.013)
      return
    }
    if (L < 6.7) return
    for (let floor = 0; floor < 4; ++floor) {
      if ((i === 6 || i === 8) && floor < 2) continue
      const y = Y + floor * PITCH
      // Openings follow two arrangements on the two halves of the bar.
      const south = i === 6 || i === 8
      const height = floor === 3 && south ? 1.52 : 1.884
      const sill = y + (floor === 3 ? 1.04 : 0.99)
      if (i === 8) {
        strip(w, 1.24, L * 0.667, sill, height, 3.46, floor === 2, 0.037, floor === 3)
        strip(w, L * 0.68, L - 0.963, sill, height, 2.95, floor === 2, 0.037, true)
      } else if (i === 6) {
        strip(w, 1.03, L - 1.04, sill, height, 3.397, floor === 3, 0.037, floor === 2)
      } else {
        strip(w, 1.21, L - 1.17, sill, height, 3.374, floor === 1, 0.037, floor === 3)
      }
      if (floor > 0) {
        w.panel(0, L, y - 0.141, y - 0.094, 0.037, 0xb2b4af)
        if (south) w.trim(0, L, y - 0.088, y + 0.029, -0.001, 0.18, C.lime, 'stone')
      }
    }
    if (i === 8 || i === 6) w.trim(0, L, 8.292, 8.545, -0.01, 0.59, C.lime, 'stone')
  })
  roofCoping(c, body, TOP, 0.479, 0.221, C.silver, FACIA)
  const az1 = angleOf(ring[4], ring[5]),
    az2 = angleOf(ring[14], ring[15])
  plantRoom(c, [-54, 13.1], 7.63, 5.58, TOP, 1.784, az1, C.lime)
  plantRoom(c, [2.7, 12.55], 9.8, 6.524, TOP, 2.218, az2, C.lime)
  plantRoom(c, [39.1, 12.01], 7.121, 4.209, TOP, 1.785, az2, PREFAB)
  if (c.detail) {
    for (let i = 0; i < 7; ++i) vent(c, [-38.52 + i * 3.79, 10.1], TOP, 1.86, 1.149, 0.884, az1)
    for (let i = 0; i < 5; ++i) vent(c, [12.765 + i * 3.02, 12.59], TOP, 1.97, 1.386, 0.98, az2)
    c.line([-40, 10.49], [-13.02, 9.98], TOP + 0.032, TOP + 0.261, 0.32, C.silver)
    c.line([11.11, 12.839], [25.82, 13.028], TOP + 0.065, TOP + 0.265, 0.319, C.silver)
  }
}

function entry(c: Craft, p: Plan) {
  const face = new Wall(c, p.p[0], p.p[20])
  const L = face.length,
    middle = L / 2
  const top = 8.36,
    floor = 1.18
  // Entrance photo: gold calligraphy, two brushed steel cylinders, blue safety
  // strip on the glass doors and wide grey stone risers.
  face.trim(0.117, L - 0.117, -0.117, top, -0.085, 0.061, C.strip)
  curtain(face, floor, top - 0.32, 2, {
    glass: 0x7b9197,
    frame: DARK,
    spandrel: 0x63767c,
    bay: 1.496,
    count: 8,
    noRibs: true,
    z: 0.083,
  })
  entryDoors(face, middle, 8.17, floor, 2.63, 0.251, 8, WINDOW)
  face.panel(middle - 4.06, middle + 4.06, floor + 0.945, floor + 1.064, 0.362, 0x335f87, 'metal')
  face.label(
    middle - 2.55,
    middle + 2.55,
    floor + 2.972,
    floor + 4.047,
    0.28,
    '物理楼',
    0xe8c674,
    true,
    true,
  )
  for (const u of [0.609, L - 0.609]) {
    const center = face.p(u, 0.36)
    c.cylinder(center, 0.375, 0.15, top - 0.114, 0xbfc3bf, 'metal', c.detail ? 20 : 10)
    if (c.detail)
      for (let j = 0; j < 6; j++) {
        const y = floor + j * 1.133
        c.cylinder(center, 0.384, y, y + 0.027, C.rail, 'metal', 20, false)
      }
  }
  face.box(0.021, L - 0.021, top - 0.186, top + 0.168, -0.09, 1.487, FACIA, 'stone')
  face.trim(0.131, L - 0.131, top - 0.238, top - 0.164, 0.11, 1.341, C.silver)
  const flight = new Wall(c, [-2.49, 19.405], [8.69, 19.405])
  stair(flight, 0.081, floor, 3.315, 8, 0xa19f99, [0.105, flight.length - 0.105])
  flight.box(0, flight.length, 0.053, floor, -0.355, 0.014, BASE)
  for (let i = 2; i < 4; ++i) {
    const y = Y + i * PITCH
    strip(face, 0.951, L - 0.951, y + 0.906, 1.9, 2.566, true, 0.038, i === 3)
  }
}

function southernRooms(c: Craft, p: Plan) {
  const top = 8.292
  c.solid(p.wedge, -0.064, top, 0xd4d4ca, 'stone', C.roof)
  c.solid(p.forebay, -0.087, top, FACIA, 'stone', C.gravel)
  for (const [plan, index] of [
    [p.wedge, 1],
    [p.forebay, 2],
  ] as const) {
    roofCoping(c, plan, top, 0.408, 0.19, C.pale, C.lime)
    c.edge(plan, (a, b, i) => {
      if (i === 0) return
      const w = new Wall(c, a, b),
        L = w.length
      w.trim(0, L, -0.055, 0.593, -0.018, 0.058, BASE, 'stone')
      w.trim(0, L, top - 0.341, top - 0.062, -0.019, 0.332, FACIA, 'stone')
      if (L < 7.3) {
        strip(w, 0.87, L - 0.871, 1.526, 2.046, 2.55, true)
        strip(w, 0.87, L - 0.871, 5.392, 1.923, 2.55, false)
        return
      }
      if (index === 1) {
        strip(w, 1.035, L - 1.055, 1.617, 1.795, 2.76, true, 0.058, true)
        strip(w, 1.035, L - 1.055, 5.682, 1.203, 2.74, false, 0.047)
        if (i === 1) {
          const pitch = L / 15
          for (let n = 0; n <= 14; ++n) {
            const x = (n + 0.539) * pitch
            w.trim(x - 0.087, x + 0.087, 1.187, 4.073, -0.008, 0.543, C.lime, 'stone')
          }
        }
      } else {
        strip(w, 0.872, L - 0.859, 1.289, 2.26, 2.293, false)
        strip(w, 0.872, L - 0.859, 5.328, 1.822, 2.293, false, 0.031, true)
      }
      w.trim(0, L, 4.221, 4.368, -0.008, 0.197, C.lime, 'stone')
      if (c.detail) w.panel(0, L, 0.879, 0.909, 0.065, REVEAL)
    })
  }
  if (c.detail) {
    const a: P = [-58.82, 22.57],
      b: P = [-18.91, 21.547]
    c.line(a, b, top, top + 0.058, 0.147, C.silver)
    for (let i = 0; i < 4; i++) vent(c, [-55.97 + i * 4.94, 23.043], top, 1.924, 1.009, 0.866)
  }
}

function labs(c: Craft, p: Plan) {
  const H = 9.045,
    passageH = 8.518
  c.solid(p.spine, -0.102, H, FACIA, 'stone', C.gravel)
  c.solid(p.annex, -0.091, H, PREFAB, 'stone', 0xa7aca9)
  c.solid(p.link, -0.082, passageH, REVEAL, 'metal', C.silver)
  for (const [j, plan] of [p.spine, p.annex, p.link].entries()) {
    const top = j === 2 ? passageH : H
    roofCoping(c, plan, top, j === 2 ? 0.223 : 0.544, 0.189, C.pale, C.lime)
    c.edge(plan, (a, b, i) => {
      if ((j === 0 && i >= 3) || (j === 1 && (i === 0 || i === 1 || i === 6 || i >= 10))) return
      const w = new Wall(c, a, b),
        L = w.length
      if (L < 1.01) return
      w.trim(0, L, 0.03, 0.773, -0.009, 0.062, 0xa5a59e, 'stone')
      if (j === 2 || (j === 1 && i === 9)) {
        curtain(w, 0.806, top - 0.34, 2, { glass: 0x6f8791, frame: 0x51616b, bay: 3.61, accent: C.silver })
      } else {
        if (j === 1 && i === 3) {
          strip(w, 1.14, L * 0.39, 1.898, 1.25, 3.157, true)
          strip(w, L * 0.64, L - 1.08, 1.898, 1.25, 3.157, true)
          w.trim(L * 0.411, L * 0.605, 0.05, 4.21, 0, 0.085, 0x929d9e, 'metal')
          if (c.detail)
            for (let k = 0; k < 15; k++) {
              const y = 0.297 + 0.246 * k
              w.panel(L * 0.418, L * 0.599, y, y + 0.033, 0.105, 0x707a7d, 'metal')
            }
        } else strip(w, 0.83, L - 0.83, 1.869, 1.526, 3.18, j === 1)
        strip(w, 0.984, L - 1.052, 5.804, 1.9, 3.233, j === 0, 0.029, true)
        w.trim(0, L, 4.358, 4.523, -0.023, 0.196, C.pale, 'stone')
        w.trim(0, L, H - 0.211, H - 0.027, -0.021, 0.172, C.lime, 'stone')
      }
    })
  }
  plantRoom(c, [39.924, -21.39], 9.662, 4.852, H, 1.437, Math.PI / 2)
  plantRoom(c, [24.256, -36.22], 8.536, 3.124, H, 1.654, 0.025, C.lime)
  if (c.detail) {
    for (let i = 0; i < 5; i++) vent(c, [17.406 + i * 3.603, -4.112], H, 2.35, 1.863, 1.372, 0.016)
    for (let i = 0; i < 4; i++) vent(c, [39.488, -13.134 - i * 5.943], H, 1.222, 1.079, 1.75)
    const center: P = [0.091, -17.145]
    c.box(...center, 1.94, 19.043, H, H + 0.141, SILL, 'metal')
    c.box(...center, 1.716, 18.856, H + 0.141, H + 0.197, 0x7d9196, 'metal')
    for (let i = 0; i <= 10; ++i)
      c.box(0.091, -26.61 + i * 1.89, 1.94, 0.091, H + 0.194, H + 0.251, SILL, 'metal')
  }
}

export function buildPhysics(c: Craft) {
  const p = physicsPlan(c.ctx)
  hall(c, p)
  entry(c, p)
  southernRooms(c, p)
  labs(c, p)
}
