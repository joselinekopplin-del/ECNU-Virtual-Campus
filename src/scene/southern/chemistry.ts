import { Craft, Wall, PALETTE as C } from '../landmarks/craft.ts'
import { type P, type Ring } from '../landmarks/plan.ts'
import {
  Frame,
  condensers,
  coping,
  dark,
  face,
  foyer,
  glass,
  grey,
  housing,
  localRing,
  panel,
  swanNeck,
  type Place,
} from './shared'

const porcelain = 0xedece5
const ribs = 0xe4e5e1
const returnWall = 0xd9deda
const shades = [0x446469, 0x577881, 0x416470, 0x406475, 0x547178, 0x4e686c, 0x56777a]
const levels = [0.12, 4.41, 8.45, 12.48, 16.45, 20.42, 24.39, 28.36, 32.33, 36.3, 41.43]
const TOP = levels[10],
  LOW = levels[3]

/** 35 daylight openings on the south front, counted between the 36 vertical
 * bands in the contractor's completion image. Continuous fins cross each slab. */
function screen(w: Wall, southOutside = false, indoor = false) {
  const c = w.c,
    n = 35,
    width = w.length
  const gap = 1.14,
    step = (width - 2 * gap) / n
  for (let i = 0; i < n; i++) {
    const a = gap + i * step,
      b = a + step,
      mid = (a + b) / 2
    const short = southOutside && i >= 26
    const start = short ? 3 : indoor ? 2 : 0
    for (let j = start; j < 10; j++) {
      const y = levels[j],
        h = levels[j + 1] - y
      const railY = y + h * 0.72
      const tone = shades[(3 * i + 5 * j) % 7]
      w.panel(a, b, y + 0.085, railY, -0.382, tone, 'glass', 0.67, 1.12)
      w.panel(a, b, railY, y + h - 0.057, -0.382, j === 9 ? 0x414d53 : 0x45555c, 'metal', 0.87, 1)
      if (c.detail) {
        w.trim(a, b, y - 0.002, y + 0.172, -0.421, -0.093, 0xc9d3cf)
        w.trim(a, b, railY - 0.046, railY + 0.045, -0.392, -0.284, 0x48585d)
        w.panel(mid - 0.046, mid + 0.046, y + 0.133, railY, -0.278, 0x405156, 'metal')
        w.panel(a, b, y + 0.562, y + 0.632, -0.299, 0x48696e, 'metal')
        if ((i + j * 3) % 5 === 2)
          w.panel(a + 0.28, b - 0.34, y + 0.264, y + 0.924, -0.32, 0x64858a, 'glass')
        if ((2 * i + j * 7) % 29 === 5) {
          w.trim(a + 0.35, b - 0.35, y + 0.25, y + 0.357, -0.43, -0.11, C.rail)
          w.panel(a + 0.35, b - 0.35, y + 0.338, y + 1.87, -0.209, 0x768c91, 'glass')
        }
      } else w.panel(a, b, y, y + 0.162, -0.034, panel)
    }
    const width = i % 5 === 0 ? 0.671 : i % 2 ? 0.484 : 0.536
    const from = short ? LOW : indoor ? levels[2] : 0.08
    w.trim(a - width * 0.5, a + width * 0.5, from, TOP, -0.446, 0.018, ribs, 'stone')
    if (c.detail && i % 5 === 0)
      for (let j = start + 1; j < 10; j++) {
        const y = levels[j]
        w.panel(a - width * 0.5, a + width * 0.5, y + 0.018, y + 0.054, 0.031, 0xb8bdba)
      }
  }
  const y = indoor ? levels[2] : 0.08
  w.trim(0, gap + 0.085, y, TOP, -0.456, 0.044, porcelain, 'stone')
  w.trim(width - gap - 0.156, width, southOutside ? LOW : y, TOP, -0.459, 0.051, porcelain, 'stone')
  w.trim(0, width, TOP - 0.071, TOP + 0.42, -0.393, 0.071, ribs, 'stone')
  if (!indoor)
    w.trim(
      0.18,
      southOutside ? gap + step * 26 : width - 0.195,
      0.05,
      0.414,
      -0.43,
      0.05,
      0x79817e,
      'stone',
    )
  else w.panel(0, width, 0.08, levels[2], -0.12, dark, 'glass')
  if (southOutside) {
    // The shorter, curved two-storey volume returns around a recessed three-level slot.
    const u = gap + step * 26
    w.trim(u - 0.47, u + 1.48, 0.07, LOW + 0.286, -0.554, 0.107, porcelain, 'stone')
    w.trim(u + 1.26, width, LOW - 0.13, LOW + 0.43, -0.46, 0.145, ribs, 'stone')
    for (let j = 0; j < 3; j++) {
      w.panel(u + 1.33, width, levels[j] + 0.06, levels[j + 1], -0.48, glass[(j + 1) % 7], 'glass')
      w.trim(u + 1.39, width, levels[j + 1] - 0.421, levels[j + 1], -0.52, -0.071, C.rail)
      for (let i = 0; i < 10; i++) {
        const x = u + 1.54 + (i * (width - u - 1.68)) / 10
        w.trim(x, x + 0.089, levels[j] + 0.02, levels[j + 1] - 0.41, -0.489, -0.34, 0x516572)
      }
    }
  }
}

function end(c: Craft, p: P, q: P, inside: boolean, north: boolean) {
  const w = new Wall(c, p, q)
  const L = w.length,
    slot = inside ? L * 0.39 : north ? L * 0.6 : L * 0.38
  const service = inside || north
  const lo = inside ? levels[2] : 0.094
  w.panel(0, L, 0.044, TOP, 0.001, returnWall)
  for (let i = 0; i < 10; i++) {
    const y = levels[i],
      height = levels[i + 1] - y
    w.panel(slot - 0.93, slot + 0.93, y + 0.079, y + height - 0.064, 0.093, 0x42555e, 'glass', 0.71, 1.16)
    w.trim(slot - 0.93, slot + 0.93, y - 0.023, y + 0.176, 0.006, 0.165, C.strip, 'metal')
    if (c.detail) {
      w.panel(slot - 0.04, slot + 0.04, y + 0.063, y + height - 0.004, 0.15, 0x252f34, 'metal')
      w.panel(slot - 0.93, slot + 0.93, y + height - 0.666, y + height - 0.094, 0.137, 0x49515a, 'metal')
    }
    if (service && (!inside || i >= 2)) {
      const x = slot + (north ? 1 : -1) * (2.33 + (i % 2) * 1.52)
      w.panel(x - 0.31, x + 0.31, y + 0.59, y + height - 0.48, 0.099, 0x5f7781, 'glass')
      if (c.detail) {
        for (let l = 0; l < 6; l++)
          w.panel(x - 0.32, x + 0.32, y + 0.61 + 0.446 * l, y + 0.653 + 0.446 * l, 0.149, 0x939a98, 'metal')
        const u = slot + (north ? 1 : -1) * (4.86 + ((i + 1) % 2) * 1.47)
        if (i > 6 || i % 3 === 0)
          w.trim(u - 0.23, u + 0.23, y + 1.05, y + height - 0.365, 0.008, 0.055, 0x7a9299)
      }
    }
  }
  // Fine vertical flutes and the staggered narrow service windows distinguish
  // the solid end walls from the primary open curtain walls.
  if (c.detail)
    for (let i = 0; i < 42; i++) {
      const u = ((i + 0.5) * L) / 42
      if (Math.abs(u - slot) > 1.072) w.panel(u, u + 0.038, lo, TOP, 0.018, 0xb3bcb8)
    }
  if (inside) {
    w.trim(0.08, L - 0.093, 0.075, levels[2] - 0.094, 0.012, 0.09, 0x34464c)
    const usable = L * 0.49
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 7; k++) {
        const u = usable * 0.075 + (k * (L - 1.61)) / 7
        w.panel(
          u,
          u + (L - 1.78) / 7 - 0.038,
          levels[j] + 0.53,
          levels[j + 1] - 0.41,
          0.127,
          0x496771,
          'glass',
        )
      }
    const center = north ? L * 0.34 : L * 0.71
    foyer(w, center, 7.38, north ? '绿色化学材料大楼 北楼' : '绿色化学材料大楼 南楼', 1.382)
  } else {
    for (let k = 0; k < 4; k++) {
      const u = slot + (north ? -1 : 1) * (1.76 + 1.21 * k)
      w.panel(u, u + 0.52, TOP - 4.215, TOP - 0.765, 0.084, 0x485861, 'metal')
    }
  }
}

function cornerReturn(f: Frame) {
  // A low white screen with deep vertical recesses wrapping the southeast corner.
  const low = levels[2] + 0.45
  const line: Ring = [
    [26.19, 44.7],
    [26.19, 47.31],
    [48.54, 47.31],
  ]
  for (let i = 1; i <= 9; i++) {
    const a = (-Math.PI * i) / 18
    line.push([48.54 - 2.28 * Math.sin(a), 45.03 + 2.28 * Math.cos(a)])
  }
  line.push([50.82, 22.66], [48.61, 22.66], [48.61, 44.7])
  const ring = f.outline(line),
    c = f.c
  c.solid(ring, 0.05, low, 0xc9cdc4, 'stone', 0x95a38a, false)
  for (const [a, b, n] of [
    [1, 2, 8],
    [11, 12, 8],
  ]) {
    const w = new Wall(c, ring[a], ring[b])
    const L = w.length
    w.panel(0, L, 0.053, low, 0.031, porcelain)
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) * L) / n
      for (let m = 0; m < 2; m++) {
        const y = levels[m] + 0.456,
          hi = levels[m + 1] - 0.094
        w.panel(x - 0.67, x + 0.67, y, hi, 0.093, 0x3f545c, 'glass', 0.68, 1.09)
        if (c.detail) w.trim(x - 0.67, x + 0.67, y + 1.37, y + 1.47, 0.082, 0.129, C.rail)
      }
      if (c.detail) {
        w.trim(x - 0.71, x - 0.6, 0.59, low - 0.59, 0.06, 0.139, 0xbac3bf)
        for (let j = 1; j < 6; j++)
          w.panel(x + 0.83, x + 1.16, 0.541 + j * 1.13, 0.552 + j * 1.13, 0.067, 0xb9b9af)
      }
    }
  }
  coping(c, ring, low, 0.52, porcelain)
  if (c.detail) {
    for (let i = 0; i < 13; i++) {
      f.box(28 + i * 1.48, 46.41, 1.36, 0.85, low, low + 0.437, i % 2 ? 0x6e7b59 : 0x64764a, 'stone')
    }
  }
}

function tower(f: Frame, north: boolean) {
  const c = f.c
  // The old site polygon reaches the footpath to Shangyi Bridge. The western
  // wall of the north block is brought 0.88 m inside the conservative collision envelope.
  const x0 = north ? -50.12 : -50.91,
    x1 = north ? 50.86 : 48.73
  const z0 = north ? -49.38 : 22.61,
    z1 = north ? -24.51 : 44.82
  const shape = f.outline([
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ])
  c.cap(shape, TOP, 0xa8aca9)
  c.cap(shape, 0.086, grey, 'stone', false)
  screen(new Wall(c, shape[0], shape[1]), !north, north)
  screen(new Wall(c, shape[2], shape[3]), false, !north)
  end(c, shape[1], shape[2], true, north)
  end(c, shape[3], shape[0], false, north)
  coping(c, shape, TOP, 0.939, porcelain)
  // A darker curb runs under the whole curtain, including the plinth.
  f.box((x0 + x1) * 0.5, (z0 + z1) * 0.5, x1 - x0, z1 - z0, -0.05, 0.168, 0x596365, 'stone')
  if (north) {
    housing(f, 36.52, -45.84, 9.87, 5.77, TOP, 2.57)
    housing(f, -26.93, -28.31, 10.18, 6.28, TOP, 2.78)
    housing(f, -45.03, -43.16, 8.08, 7.24, TOP, 2.59)
    condensers(f, 35.75, -39.06, 6, 6, TOP, 2.29)
    condensers(f, -46.11, -32.48, 4, 3, TOP, 2.26)
    f.box(2.84, -35.81, 66.72, 1.19, TOP + 1.51, TOP + 2.27, 0xb7c1c1)
    for (const z of [-39.74, -32.26]) {
      f.box(1.13, z, 58.69, 0.41, TOP + 1.76, TOP + 2.079, 0x8c9a97)
      if (c.detail)
        for (let i = 0; i < 16; i++)
          f.box(-26.83 + i * 3.72, z, 0.109, 0.551, TOP + 1.96, TOP + 2.135, 0xc6ceca)
    }
    for (let j = 0; j < 8; j++) {
      const x = -28.01 + j * 8.17
      // Interlocking supply trunks on the northern plant deck.
      f.box(x, -36.59, 3.26, 13.52, TOP + 0.33, TOP + 1.79, 0xd1d1c6)
      f.box(x + 1.54, -42.94, 6.14, 1.938, TOP + 0.43, TOP + 1.78, 0xb6c3c3)
      f.box(x - 0.47, -31.12, 3.99, 2.35, TOP + 0.42, TOP + 2.06, 0xf0efe2)
      f.box(x + 3.18, -35.58, 1.471, 17.365, TOP + 0.38, TOP + 1.17, C.silver)
      if (c.detail) {
        for (let i = 0; i < 6; i++)
          f.box(x, -41.86 + i * 2.04, 3.39, 0.106, TOP + 1.68, TOP + 1.892, 0x909e9e)
        for (const k of [-1, 1])
          f.box(x + 0.55, -34.58 + k * 4.5, 2.49, 0.33, TOP + 0.02, TOP + 0.39, 0x4e5e61)
      }
    }
    for (let i = 0; i < 6; i++) swanNeck(f, -33.28 + i * 11.71, -46.66, TOP, 0.638, 1)
    f.box(0.07, -28.43, 59, 1.144, TOP + 0.04, TOP + 1.01, C.silver)
  } else {
    housing(f, -43.05, 26.86, 11.31, 5.46, TOP, 2.14)
    housing(f, 22.31, 39.59, 13.85, 8.94, TOP, 2.354)
    condensers(f, 29.35, 24.96, 8, 7, TOP, 2.38)
    condensers(f, -46.64, 33.11, 3, 4, TOP, 2.07)
    // The south roof's light-coloured arches are conspicuous in the 2026 photographs.
    for (let j = 0; j < 7; j++) {
      const x = -35.64 + j * 7.56
      swanNeck(f, x, 26.52, TOP, 1.036, 1)
      swanNeck(f, x - 1.63, 41.27, TOP, 1.052, -1)
      swanNeck(f, x + 1.87, 41.27, TOP, 0.952, 1)
      f.box(x, 33.09, 3.35, 7.13, TOP + 0.13, TOP + 1.25, 0xd9d9d0)
      if (c.detail)
        for (let k = 0; k < 3; k++) f.box(x, 30.32 + 2.53 * k, 3.55, 0.119, TOP + 0.96, TOP + 1.3, C.silver)
    }
    swanNeck(f, 19.71, 28.41, TOP, 1.084, 1)
    f.box(-11.05, 35.24, 55.23, 0.811, TOP + 0.89, TOP + 1.91, 0xadbcba)
    for (let i = 0; i < 13; i++) {
      const x = -34.56 + i * 4.19
      f.box(x, 33.82, 0.58, 7.47, TOP + 1.254, TOP + 1.77, 0xc2c6c1)
    }
    for (const zz of [29.08, 37.31]) f.box(-11.87, zz, 56.14, 1.174, TOP + 0.169, TOP + 1.265, 0xb7c0bc)
    cornerReturn(f)
  }
}
function podium(c: Craft, f: Frame, place: Place) {
  const shape = localRing(place, 2),
    h = LOW - 0.14
  c.solid(shape, -0.021, h, 0x66787c, 'stone', 0xb9bcb6, false)
  const curve = shape.slice(1, -1).reverse()
  for (let i = 0; i < curve.length - 1; i++) {
    const w = new Wall(c, curve[i], curve[i + 1]),
      n = Math.max(3, Math.round(w.length / 1.57))
    for (let j = 0; j < 3; j++) {
      const y = levels[j],
        high = levels[j + 1] - 0.11
      for (let k = 0; k < n; k++) {
        const u = (k * w.length) / n,
          v = u + w.length / n
        w.panel(
          u + 0.024,
          v - 0.024,
          y + 0.17,
          high - 0.102,
          0.096,
          shades[(i + j * 3 + k) % 7],
          'glass',
          0.56,
          1.13,
        )
        if (c.detail) {
          w.trim(u - 0.034, u + 0.034, y + 0.12, high, 0.016, 0.214, 0x65747a)
          w.panel(u, v, y + 2.97, y + 3.053, 0.166, 0xacbcbd, 'metal')
        }
      }
      w.trim(0, w.length, y, y + 0.26, 0.009, 0.274, C.rail)
      w.trim(0, w.length, high - 0.13, high, 0.016, 0.255, C.silver)
    }
    if (i === 2) foyer(w, w.length / 2, 7.2, '绿色化学材料大楼', 2.04)
  }
  const west = f.wall(-51, -24, -51, 23)
  for (let i = 0; i < 17; i++) {
    const u = (i * west.length) / 17
    west.trim(u, u + 1.27, 0.1, h, -0.016, 0.096, porcelain, 'stone')
    west.panel(u + 1.31, u + 2.68, 0.26, h - 0.34, 0.07, 0x456476, 'glass')
    if (c.detail)
      for (const y of [4.22, 8.24]) west.trim(u + 1.26, u + 2.723, y, y + 0.164, 0.007, 0.166, C.rail)
  }
  const paving = f.outline([
    [32.71, -18.2],
    [51.66, -18.2],
    [51.66, 17.83],
    [31.93, 17.83],
    [25.86, 14.38],
    [21.96, 3.54],
    [22.23, -4.924],
    [27.89, -15.82],
  ])
  c.solid(paving, -0.07, 0.094, 0x868681, 'stone', 0xb9b8ac, false)
  if (c.detail)
    for (const z of [-16, -12, -8, -4, 0, 4, 8, 12, 16]) {
      const x = 23.03 + Math.pow(Math.abs(z) / 17, 2) * 8.63
      f.box((x + 51.65) * 0.5, z, 51.65 - x, 0.038, 0.094, 0.102, 0x838780, 'stone')
    }
  // Elevated link. The notch below the link remains open on the east side.
  const terrace = f.outline([
    [36.11, -25.02],
    [45.57, -25.02],
    [45.57, 23.09],
    [37.17, 23.09],
    [26.57, 14.01],
    [21.73, 3.93],
    [22.75, -5.17],
    [27.53, -15.46],
  ])
  c.solid(terrace, 8.168, h, 0x9ea6ab, 'stone', 0xb4b8ae)
  f.box(-5.74, -24.256, 88.91, 0.72, 7.77, h, 0x9da8a7, 'stone')
  // The covered access below the upper link is kept free of columns.
  for (const x of [34.27, 42.74])
    for (const z of [-17.6, -11.7, -5.84, 0.0, 5.84, 11.7, 17.6]) {
      f.box(x, z, 1.21, 0.278, 8.104, 8.173, 0x46535b, 'metal')
      f.box(x, z, 1.12, 0.212, 8.081, 8.116, 0xf5ebd6, 'lamp')
    }
  const front = f.wall(45.63, 22.45, 45.63, -24.32)
  const n = 15
  for (let j = 0; j < n; j++) {
    const a = (front.length * j) / n,
      b = (front.length * (j + 1)) / n
    front.trim(a, b, 8.162, h - 0.097, 0.008, 0.22, face, 'stone')
    front.panel(a + 0.86, b - 0.886, 8.364, h - 0.491, 0.297, 0x455e67, 'glass')
    if (c.detail) front.trim(a + 0.85, a + 0.924, 8.314, h - 0.455, 0.24, 0.31, C.strip)
  }
  front.trim(-0.07, front.length + 0.07, 8.03, 8.29, -0.18, 0.387, 0xd2d4d1, 'stone')
  front.trim(-0.07, front.length + 0.07, h - 0.14, h + 0.21, -0.073, 0.408, porcelain, 'stone')
  // Exterior planters on the lower roof and two recessed, open equipment yards.
  f.box(-1.67, 0.01, 34.17, 38.63, h, h + 0.214, 0xc2c1b6, 'stone')
  for (const z of [-18.39, 18.39]) f.box(-1.61, z, 33.76, 1.16, h + 0.076, h + 0.66, 0x78865a, 'stone')
  for (const x of [-17.83, 14.84]) f.box(x, 0.03, 1.36, 36.86, h + 0.156, h + 0.626, 0x788261, 'stone')
  f.box(29, -9.13, 15.24, 19.47, h + 0.027, h + 0.16, 0x666e62)
  f.box(29, 11.59, 14.71, 14.45, h + 0.018, h + 0.18, 0x9ba5a3)
  condensers(f, 24.42, 8.16, 5, 3, h + 0.224, 2.2)
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 3; k++) {
      const p = f.p(24.36 + k * 4.49, -15.72 + j * 5.93)
      c.cylinder(p, 0.823, h + 0.09, h + 0.955, 0xbec7c6, 'metal', c.detail ? 14 : 7)
      c.cylinder(p, 0.63, h + 0.921, h + 1.02, C.strip, 'metal', c.detail ? 12 : 7)
    }
  for (const z of [-21.65, 20.88]) f.box(23.21, z, 41.66, 1.57, h + 0.017, h + 0.687, 0x737d59, 'stone')
  for (const x of [38.91, 43.83])
    f.box(x, 0, 1.61, 40.9, h + 0.01, h + 0.58, x < 40 ? 0x808e60 : face, 'stone')
  f.box(-34.65, 0.11, 23.81, 38.61, h + 0.04, h + 0.59, 0x929c96, 'stone')
  f.box(-34.65, 0.11, 21.74, 36.47, h + 0.59, h + 0.7, 0xbec7bd, 'stone')
  for (let j = 0; j < 5; j++) {
    f.box(-34.63, -13.31 + j * 6.66, 19.73, 2.88, h + 0.71, h + 1.2, 0x869c9d, 'metal')
    if (c.detail)
      for (let k = -4; k <= 4; k++)
        f.box(-34.63 + k * 2.18, -13.31 + j * 6.66, 0.09, 2.96, h + 1.19, h + 1.29, C.pale)
  }
  if (c.detail) {
    for (let i = 0; i < 12; i++) f.box(-15.88 + i * 2.67, 0, 0.031, 35.36, h + 0.22, h + 0.251, 0x949f97)
    for (let j = 0; j < 6; j++) f.box(26.32 + j * 3.26, -0.87, 0.06, 43.51, 8.128, 8.222, 0x7c8b8b)
  }
}

export function greenChemistry(c: Craft, place: Place) {
  const f = new Frame(c, [0, 0], place.angle)
  tower(f, true)
  tower(f, false)
  podium(c, f, place)
}
