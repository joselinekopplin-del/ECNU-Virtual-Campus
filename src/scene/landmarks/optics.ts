/**
 * Optics Building. Five habitable levels visible on the photographed A wing,
 * plus a recessed roof plant zone. Facade divisions reproduce the masonry
 * plinth, dark second floor and the large overhanging limestone frame.
 */
import { Craft, Wall, PALETTE as C, tone, v3 } from './craft.ts'
import { add, opticsPlan, rect } from './plan.ts'
import type { P, Ring } from './plan.ts'
import { curtain, entryDoors, plantRoom, roofCoping, seams, stair, vent } from './details.ts'

const STONE = 0xd8d4c6
const LINING = 0xc8c4b9
const SHADOW = 0x323637
const BRICK = 0x776a55
const DARK_BRICK = 0x664b40
const RIB = 0x82725a
const PANEL = 0x8c7973
const IRON = 0x303a42
const BLUE = 0x547586
const GRILLE = 0x3a444c
const SILL = 0.71
const LEVEL_2 = 5.79
const LEDGE = 9.23
const UPPER = 21.97
const ROOF = 22.49
const PITCH = (UPPER - LEDGE) / 3
type Plan = ReturnType<typeof opticsPlan>

function brick(w: Wall, p: number, q: number, low: number, high: number, z: number, color: number) {
  w.panel(p, q, low, high, z, color, 'stone', 0.74, 1)
  if (!w.c.detail || q - p < 0.31) return
  const n = Math.round((q - p) / 0.226)
  for (let i = 0; i < n; i++) {
    const x = p + (i * (q - p)) / n + 0.04
    const k = (i * 67 + 391) % 13
    if (k % 3 !== 0) {
      const a = low + 0.107 + ((high - low - 0.715) * k) / 13
      w.panel(x, x + 0.015, a, Math.min(high - 0.037, a + 0.374 + k * 0.017), z + 0.009, tone(color, 1.39))
    }
    if (k % 4 === 0) w.panel(x, x + 0.012, low, high, z + 0.004, tone(color, 0.89))
  }
}

/** Window reveal and steel-framed casement. The lighter blue leaf opens out. */
function casement(
  w: Wall,
  l: number,
  r: number,
  lo: number,
  hi: number,
  z: number,
  seed: number,
  bars = 2,
  opening = false,
  full = false,
) {
  if (r - l < 0.15) return
  const c = w.c,
    width = r - l
  const glass = tone(BLUE, 0.872 + ((seed * 17) % 7) * 0.042)
  w.panel(l, r, lo, hi, z, IRON, 'metal')
  if (!c.detail) {
    w.panel(l + 0.06, r - 0.06, lo + 0.11, hi - 0.12, z + 0.033, glass, 'glass', 0.68, 1.16)
    return
  }
  const y0 = lo + (full ? 0.112 : 0.332)
  const y1 = hi - 0.22
  w.panel(l + 0.075, r - 0.075, y0, y1, z + 0.032, glass, seed % 5 === 3 ? 'metal' : 'glass', 0.67, 1.19)
  if (!full) w.panel(l + 0.06, r - 0.06, lo + 0.07, y0 - 0.03, z + 0.03, 0x59636c, 'metal')
  const yb = y1 - (y1 - y0) * 0.283
  w.panel(l + 0.042, r - 0.042, yb, yb + 0.061, z + 0.054, IRON, 'metal')
  w.panel(l + 0.042, r - 0.042, y0 + 0.32, y0 + 0.385, z + 0.054, IRON, 'metal')
  for (let i = 1; i < bars; ++i) {
    const u = l + (width * i) / bars
    w.panel(u - 0.039, u + 0.039, y0 - 0.013, y1 + 0.019, z + 0.072, IRON, 'metal')
  }
  if (opening && width > 0.59) {
    const a = w.p(l + 0.078, z + 0.081),
      b = w.p(l + Math.min(0.79, width * 0.81), z + 0.285)
    c.panel(a, b, y0 + 0.396, yb - 0.031, 0x7295a5, 'glass')
    c.line(a, b, y0 + 0.367, y0 + 0.422, 0.046, SHADOW)
    c.line(a, b, yb - 0.082, yb - 0.021, 0.046, SHADOW)
    c.box(...b, 0.055, 0.052, y0 + 0.4, yb, SHADOW, 'metal')
  }
  w.trim(l - 0.035, r + 0.053, lo - 0.047, lo + 0.044, z + 0.001, z + 0.119, 0x5c666b)
}

/** The west entry sits under the cantilever, with the bilingual stone name band. */
function westEntry(c: Craft, w: Wall) {
  const l = w.length
  const start = l - 16.73,
    doorEnd = l - 6.42
  brick(w, doorEnd, l, 0.07, LEVEL_2, 0.157, BRICK)
  w.trim(doorEnd + 0.115, l - 0.102, 3.112, 4.218, 0.177, 0.221, 0x574d40, 'stone')
  w.panel(doorEnd + 0.221, l - 0.179, 3.186, 4.108, 0.239, 0x635847, 'stone')
  w.label(doorEnd + 0.51, doorEnd + 3.028, 3.3, 4.041, 0.275, '光学大楼', 0xe9ece6)
  w.label(doorEnd + 3.135, l - 0.452, 3.372, 3.794, 0.281, 'OPTICS BUILDING', 0xdadee0)
  w.trim(doorEnd - 0.12, l + 0.021, LEVEL_2 - 0.145, LEVEL_2, 0.141, 0.284, 0xb9b6a4)
  w.panel(start, doorEnd, SILL - 0.06, 4.221, 0.079, DARK_BRICK)
  const count = 3,
    bay = (doorEnd - start) / count
  for (let i = 0; i < count; i++) {
    const x = start + bay * (i + 0.5)
    const width = bay - 0.79
    entryDoors(w, x, width, SILL, 2.6, 0.16, 2, SHADOW)
    casement(w, x - width / 2, x + width / 2, 3.263, 4.518, 0.092, i + 3, 3, false, true)
    w.box(x - bay / 2 + 0.116, x + bay / 2 - 0.126, 3.158, 3.307, 0.065, 0.895, SHADOW, 'metal')
    if (c.detail) {
      for (let j = 0; j < 2; j++) {
        const u = x + (j === 0 ? -0.85 : 0.85)
        c.beam(v3(w.p(u, 0.808), 3.288), v3(w.p(u, 0.1), 3.861), 0.042, 0.047, IRON)
      }
    }
  }
  brick(w, start, doorEnd, 4.523, LEVEL_2, 0.122, BRICK)
  const stairs = new Wall(c, w.p(start - 0.362, 0.079), w.p(doorEnd + 1.503, 0.079))
  stair(stairs, 0.065, SILL, 3.29, 5, 0xbabab2, [0.074, stairs.length - 0.121])
  // West facade before the public entrance.
  const dx = (start - 0.64) / 8
  for (let i = 0; i < 8; i++) {
    const x = i * dx + 0.25
    const b = x + dx - 0.37
    const upper = 4.416
    if (i === 1 || i === 5 || i === 7) {
      casement(w, x, b, SILL + 0.213, upper, 0.065, i + 3, 3)
    } else {
      w.panel(x, b, 0.38, upper, 0.043, 0x694d3f)
      casement(w, b - 0.664, b, 1.317, upper, 0.081, i, 1, false)
    }
    w.trim(x - 0.189, x + 0.082, 0.397, upper, 0.06, 0.263, RIB, 'stone')
  }
  brick(w, 0, start, 4.47, LEVEL_2, 0.117, BRICK)
}

function lowerSouth(c: Craft, w: Wall, isB: boolean) {
  const n = isB ? 10 : 18
  const width = w.length / n
  const secondary = 3
  w.panel(0, w.length, 0.12, LEVEL_2, 0.03, DARK_BRICK)
  for (let i = 0; i < n; ++i) {
    const a = i * width,
      b = a + width
    const thrust = isB ? 0.628 : 1.104
    if (i === secondary && !isB) {
      entryDoors(w, (a + b) / 2, width - 0.42, SILL, 2.72, 0.176, 2, IRON)
      w.box(a - 0.057, b + 0.057, 3.338, 3.471, 0.16, 1.367, SHADOW, 'metal')
      stair(new Wall(c, w.p(a), w.p(b)), 0.08, SILL, 1.366, 4, C.concrete, [0.191, width - 0.19])
      continue
    }
    const left = a + (i ? 0.263 : 0.038)
    // Each bay recesses a tall opening between heavy brown return walls.
    w.box(left, b - 1.05, 0.077, LEVEL_2, 0.025, thrust, RIB, 'stone')
    brick(w, left, b - 1.05, 0.176, LEVEL_2 - 0.05, thrust + 0.008, RIB)
    w.trim(b - 1.051, b - 0.869, 0.089, LEVEL_2, 0.032, thrust + 0.018, 0x71624d, 'stone')
    w.panel(b - 0.819, b + 0.103, 0.191, 4.56, 0.081, SHADOW)
    w.panel(b - 0.726, b + 0.011, 0.661, 4.386, 0.147, 0x3c525d, i % 3 ? 'glass' : 'metal', 0.61, 1.11)
    w.trim(left - 0.045, b - 0.878, LEVEL_2 - 0.094, LEVEL_2 + 0.052, 0.025, thrust + 0.139, 0xb2ac96)
  }
}
function podium(c: Craft, ring: Ring, isB: boolean, courtyard?: Ring) {
  c.solid(ring, -0.109, LEVEL_2, BRICK, 'stone', RIB, false, courtyard ? [courtyard] : [])
  c.edge(ring, (a, b, i) => {
    const w = new Wall(c, a, b)
    if (!isB && i === 3) westEntry(c, w)
    else if (i === 2) lowerSouth(c, w, isB)
    else if (i === 0 || (i === 1 && isB)) {
      w.panel(0, w.length, 0.149, LEVEL_2, 0.024, DARK_BRICK)
      const n = Math.max(5, Math.round(w.length / 3.74))
      for (let k = 0; k < n; k++) {
        const x = (k * w.length) / n
        if (k % 4 === 3) {
          w.trim(x + 0.18, x + w.length / n - 0.196, 0.182, LEVEL_2 - 0.51, 0.04, 0.15, RIB, 'stone')
          continue
        }
        casement(w, x + 0.374, x + w.length / n - 0.267, 0.946, 4.362, 0.041, k, 3)
        w.trim(x - 0.016, x + 0.176, 0.18, LEVEL_2, 0.028, 0.351, RIB, 'stone')
      }
    }
    w.trim(0, w.length, LEVEL_2 - 0.078, LEVEL_2 + 0.053, 0.001, 0.188, SILL_COLOR, 'metal')
  })
}
const SILL_COLOR = 0xadad9f

function upperOffice(w: Wall, eastWing: boolean, rear: boolean) {
  const n = eastWing ? 11 : 21
  const dx = w.length / n
  w.panel(0, w.length, LEDGE, UPPER, 0.012, PANEL, 'stone', 0.82, 1)
  for (let i = 0; i < n; i++) {
    const x = dx * i
    const end = x + dx
    const tint = tone(PANEL, 0.942 + ((i * 5) % 7) * 0.014)
    w.panel(x + 0.03, end - 0.02, LEDGE + 0.121, UPPER, 0.022, tint, 'stone', 0.9, 1.04)
    for (let f = 0; f < 3; f++) {
      const y = LEDGE + f * PITCH
      const key = (i + f * 7 + (rear ? 8 : 1)) % 15
      const slot = (i < 2 && f === 0) || (key === 3 && !rear)
      const align = i % 3 === 0 ? 0.638 : 0.501
      const center = x + dx * (slot ? 0.63 : align)
      const hw = slot ? 0.332 : i < 2 && f > 0 ? dx * 0.371 : dx * 0.277
      const a = center - hw,
        b = Math.min(center + hw, end - 0.121)
      casement(w, a, b, y + 0.246, y + PITCH - 0.094, 0.054, key, slot ? 1 : 2, false, f > 0 && i < 2)
      if (w.c.detail) {
        w.trim(a - 0.143, a - 0.053, y + 0.186, y + PITCH, 0.029, 0.266, 0x6c5b57, 'stone')
        w.trim(b + 0.008, b + 0.067, y + 0.186, y + PITCH, 0.03, 0.244, 0x705d56, 'stone')
      }
      // The upper white framing shifts every few modules, as on the south side.
      if ((i % 4 === 2 && f >= 1) || (i % 4 === 0 && f === 0) || i === 0) {
        w.trim(x - 0.067, x + 0.153, y - 0.019, y + PITCH + 0.097, -0.018, 0.441, STONE, 'stone')
      } else if (i % 4 === 3) {
        w.trim(x - 0.086, x + 0.106, y + 0.099, y + PITCH - 0.036, 0.027, 0.218, 0x665652, 'stone')
      }
    }
  }
  for (let i = 0; i <= 3; i++) {
    const y = LEDGE + i * PITCH
    w.trim(0, w.length, y - 0.024, y + (i === 3 ? 0.39 : 0.234), -0.025, 0.463, STONE, 'stone')
  }
  for (const u of [0, w.length - 0.314]) w.trim(u, u + 0.314, LEDGE, ROOF, 0.017, 0.453, STONE, 'stone')
}

function whiteEnd(w: Wall, long: boolean) {
  const L = w.length,
    c = w.c
  w.panel(0, L, LEDGE, ROOF, 0.022, STONE, 'stone', 0.895, 1)
  if (c.detail) seams(w, LEDGE + 0.13, ROOF - 0.06, 0.031, 0xc8c6bd, 1.28, 1.304, 0.014)
  const n = long ? 18 : 15
  const bay = (L - 2.41) / n
  for (let i = 0; i < n; ++i) {
    const x = 1.205 + i * bay
    const pair = i < 2 || i >= n - 2
    const center = Math.floor(n * 0.5)
    const tall = i === center - 1 || i === center
    if (tall) w.panel(x - 0.015, x + bay - 0.142, LEDGE + 0.353, UPPER - 0.197, 0.067, 0x514640)
    for (let j = 0; j < 3; j++) {
      if (!tall && !pair && (j + i * 4) % 3 === 0) continue
      const y = LEDGE + j * PITCH
      const l = x + (pair ? 0.37 : tall ? 0.049 : 0.412)
      const h = pair ? 1.136 : tall ? bay - 0.297 : 0.686
      casement(
        w,
        l,
        l + h,
        y + 0.381,
        y + PITCH - 0.089,
        0.081,
        i * 3 + j,
        pair ? 1 : tall ? 2 : 1,
        (i + j * 5) % 6 === 2,
        false,
      )
      if (c.detail) w.trim(l - 0.078, l, y + 0.247, y + PITCH + 0.012, 0.026, 0.145, 0xb7b3aa, 'stone')
    }
  }
  w.trim(0, L, LEDGE - 0.018, LEDGE + 0.249, 0.011, 0.168, STONE, 'stone')
  w.trim(0, L, UPPER - 0.025, ROOF, 0.016, 0.171, STONE, 'stone')
}

function labFloor(c: Craft, ring: Ring, upper: Ring, isB: boolean, hole?: Ring) {
  const holes = hole ? [hole] : []
  c.solid(ring, LEVEL_2, LEDGE, 0x36474f, 'metal', 0x7f8279, true, holes)
  c.edge(ring, (a, b, i) => {
    if ((!isB && i === 1) || (isB && i === 3)) return
    const w = new Wall(c, a, b)
    const n = Math.round(w.length / 2.65)
    const dx = w.length / n
    for (let j = 0; j < n; j++) {
      const l = j * dx + 0.184
      if (j % 5 === 3) {
        w.trim(l, l + dx * 0.859, LEVEL_2 + 0.072, LEDGE, 0.012, 0.101, GRILLE)
        continue
      }
      casement(
        w,
        l,
        l + dx * 0.851,
        LEVEL_2 + 0.216,
        LEDGE - 0.187,
        0.033,
        j + (isB ? 1 : 2),
        2,
        j % 6 === 1,
        true,
      )
    }
  })
  c.solid(upper, LEDGE, ROOF, STONE, 'stone', 0xb4b5af, true, holes)
  c.edge(upper, (a, b, i) => {
    const w = new Wall(c, a, b)
    if (i === 2 || (i === 0 && !isB)) upperOffice(w, isB, i === 0)
    else if (i === 0 && isB) {
      // North side of the eastern wing, seen from the cherry-tree walk.
      curtain(w, LEDGE + 0.076, UPPER - 0.04, 3, {
        glass: 0x486573,
        frame: 0x2f424c,
        bay: 2.166,
        accent: C.rail,
      })
      for (const u of [0, w.length - 0.55]) w.trim(u, u + 0.55, LEDGE, ROOF, 0.08, 0.413, C.lime, 'stone')
    } else whiteEnd(w, isB)
  })
  roofCoping(c, upper, ROOF, 0.369, 0.192, 0xc3c3bb, STONE)
  if (hole) {
    c.edge(
      hole,
      (a, b) => {
        const w = new Wall(c, a, b)
        curtain(w, SILL + 0.07, ROOF - 0.29, 5, {
          frame: 0x566463,
          glass: 0x546970,
          accent: C.pale,
          bay: 3.13,
        })
      },
      true,
    )
    roofCoping(c, hole, ROOF, 0.32, 0.189, C.silver, LINING, true)
  }
}
function link(c: Craft, p: Plan) {
  const top = 14.158
  c.solid(p.join, -0.073, top, C.strip, 'metal', C.gravel)
  c.edge(p.join, (a, b, i) => {
    if (i === 1 || i === 3) return
    const w = new Wall(c, a, b)
    curtain(w, SILL, top - 0.351, 3, {
      glass: 0x3e6171,
      frame: IRON,
      accent: C.silver,
      bay: 2.35,
      ledge: 0.18,
    })
    w.trim(0, w.length, top - 0.65, top - 0.074, 0.04, 0.373, RECESS, 'metal')
    if (i === 2) {
      entryDoors(w, w.length / 2, 6.023, 0.146, 3.25, 0.327, 6, C.rail)
      w.box(w.length / 2 - 3.875, w.length / 2 + 3.875, 3.51, 3.727, 0.034, 2.378, DARK_STEEL, 'metal')
      for (const z of [-3.642, 3.642])
        c.cylinder(w.p(w.length / 2 + z, 2.102), 0.105, 0.005, 3.51, IRON, 'metal', c.detail ? 10 : 6)
    }
  })
  roofCoping(c, p.join, top, 0.349, 0.171, C.silver, C.roof)
  const glass = rect(9.736, -17.54, 17.422, 20.157)
  c.solid(glass, top, top + 0.254, C.rail, 'metal', 0x76858b)
  if (c.detail)
    for (let k = 0; k < 20; ++k)
      c.box(13.58, -17.52 + k * 1.979, 7.71, 0.13, top + 0.25, top + 0.345, C.pale, 'metal')
}
const RECESS = 0x697375
const DARK_STEEL = 0x404f55

function roofs(c: Craft) {
  const h = ROOF
  // Height of the roof plant is treated as approximate, not as a sixth
  // occupied floor. The roof remains open around the east light well.
  plantRoom(c, [-55.713, -13.798], 8.7, 5.873, h, 1.869, 0.023, LINING)
  plantRoom(c, [-4.719, 16.371], 9.375, 5.658, h, 2.059, 0.044, LINING)
  plantRoom(c, [37.721, -24.266], 10.18, 5.231, h, 1.698, -0.044, LINING)
  if (!c.detail) return
  for (let i = 0; i < 5; ++i) {
    vent(c, [-28.393 + 3.33 * i, -11.281], h, 2.171, 1.794, 1.145, 0.046, C.silver)
    vent(c, [-44.271 + 4.72 * i, 14.508], h, 2.113, 1.447, 1.032, 0.046)
  }
  for (let i = 0; i < 4; ++i) vent(c, [50.359, -13.028 + i * 5.073], h, 1.824, 2.835, 0.922, 0.023)
  const walk = (a: P, b: P, width: number) => c.line(a, b, h + 0.006, h + 0.057, width, 0xa5a7a1, 'stone')
  walk([-56.7, 1.39], [3.2, 3.969], 1.12)
  walk([-5.273, -13.24], [-6.171, 16.215], 1.067)
  walk([24.183, 10.531], [53.483, 10.133], 1.079)
  walk([24.298, -20.311], [24.298, 9.934], 0.995)
  c.line([-31.093, -10.359], [-4.213, -9.621], h + 0.018, h + 0.394, 0.844, C.silver)
  c.line([-45.171, 12.882], [-4.173, 14.136], h + 0.045, h + 0.274, 0.514, C.silver)
  for (const [x, z] of [
    [-26.69, -11.31],
    [-20.15, -11.1],
    [-14.1, -10.95],
    [48.573, -9.3],
  ]) {
    c.cylinder([x, z], 0.31, h, h + 1.207, C.silver, 'metal', 10)
    c.cylinder([x, z], 0.398, h + 1.206, h + 1.291, C.pale, 'metal', 10)
  }
}

export function buildOptics(c: Craft) {
  const p = opticsPlan(c.ctx)
  const aUpper = p.a.map((v, i) => add(v, i === 0 || i === 3 ? [-1.862, -0.25] : [-0.024, -0.23]))
  const bUpper = p.b.map((v, i) => add(v, i === 0 || i === 1 ? [0.018, -0.74] : [0.025, 0.008]))
  podium(c, p.a, false)
  podium(c, p.b, true, p.court)
  labFloor(c, p.a, aUpper, false)
  labFloor(c, p.b, bUpper, true, p.court)
  link(c, p)
  roofs(c)
}
