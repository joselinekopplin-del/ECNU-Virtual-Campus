import { Craft, Wall, PALETTE as C, tone, type V } from '../landmarks/craft.ts'
import { angleOf, mix, span, type P, type Ring } from '../landmarks/plan.ts'
import {
  Frame,
  bandedGround,
  coal,
  condensers,
  coping,
  face,
  foyer,
  glass,
  grey,
  housing,
  localRing,
  panel,
  roof,
  swanNeck,
  type Place,
} from './shared'

const podiumH = 9.12,
  stone = 0xe0dfdb,
  darkTrim = 0x39424b

/**
 * Continuous walls are folded about the recorded survey corner. This short
 * quadratic transition is used above the podium only. Both ends and the
 * ground-level contacts of the shared galleries stay at their mapped positions.
 */
function folded(a: P, knee: P, b: P, nLeft: number, nRight: number): Ring {
  const A = mix(knee, a, Math.min(0.17, 6 / span(a, knee)))
  const B = mix(knee, b, Math.min(0.17, 6 / span(knee, b)))
  const out: Ring = []
  const cuts = 4
  for (let k = 0; k < nLeft - 2; k++) out.push(mix(a, A, k / (nLeft - 2)))
  for (let k = 0; k < cuts; k++) {
    const t = k / cuts
    out.push(mix(mix(A, knee, t), mix(knee, B, t), t))
  }
  for (let k = 0; k < nRight - 2; k++) out.push(mix(B, b, k / (nRight - 2)))
  out.push(b)
  return out
}

function glazedBay(
  w: Wall,
  i: number,
  floor: number,
  y0: number,
  y1: number,
  balcony: boolean,
  first: boolean,
  last: boolean,
  top: boolean,
) {
  const c = w.c,
    L = w.length
  const merge = (i + floor * 2) % 5
  const left = first ? 0.65 : !balcony && merge === 4 ? 0.044 : 0.31
  const right = L - (last ? 0.62 : !balcony && merge === 3 ? 0.044 : 0.31)
  const low = y0 + (floor === 0 ? 0.56 : 0.444),
    high = y1 - (top ? 0.59 : 0.376)
  const recessed = balcony ? -1.46 : -0.248
  const material = tone(stone, (i * 7 + floor * 5) % 13 === 3 ? 0.988 : 1)
  if (!c.detail && !balcony) {
    // At a campus-wide distance preserve separate strips, without emitting
    // the ten hidden jamb faces around each recessed window.
    const a = (i + floor) % 2 === 0 ? left + 0.38 : left,
      b = (i + floor) % 2 === 0 ? right : right - 0.38
    w.panel(0, L, y0, low, 0, material)
    w.panel(0, L, high, y1, 0, material)
    w.panel(0, left, low, high, 0, material)
    w.panel(right, L, low, high, 0, material)
    w.panel(left, a, low, high, 0, darkTrim, 'metal')
    w.panel(b, right, low, high, 0, darkTrim, 'metal')
    w.panel(a, b, low, high, 0, glass[(i * 5 + floor * 13) % 7], 'glass', 0.76, 1.025)
    return
  }
  w.trim(0, L, y0, low, recessed, 0.035, material, 'stone')
  w.trim(0, L, high, y1, recessed, 0.035, material, 'stone')
  w.trim(0, left, low, high, recessed, 0.035, material, 'stone')
  w.trim(right, L, low, high, recessed, 0.035, material, 'stone')
  // Recessed glass and alternating black vent panels give the facade its
  // changing grouped rhythm, visible from the bridge and the courtyard.
  const u = left + 0.025,
    v = right - 0.025,
    mid = (u + v) * 0.5
  if (balcony) {
    w.panel(u, v, low, high, recessed, 0x34515b, 'glass', 0.68, 0.89)
    w.box(u, v, low, low + 0.18, -1.54, 0.095, 0x999fa0)
    w.trim(u, v, low + 0.15, low + 0.89, -0.097, -0.031, 0x5a747c, 'metal')
    w.trim(u, v, low + 0.914, low + 0.984, -0.122, 0.031, C.rail)
    if (c.detail) {
      w.panel(mid - 0.048, mid + 0.047, low + 0.19, high, recessed + 0.04, C.silver, 'metal')
      for (const q of [u + 0.077, mid, v - 0.077])
        w.trim(q - 0.03, q + 0.03, low + 0.17, low + 0.98, -0.065, 0.025, C.silver)
      w.trim(u, v, high - 0.13, high - 0.025, -1.29, -0.08, 0xa6907e, 'stone')
    }
    return
  }
  const tint = glass[(i * 5 + floor * 13) % glass.length]
  const side = (i + floor) % 2 ? 1 : -1
  const width = Math.min(0.716, L * ((i + floor) % 3 === 1 ? 0.193 : 0.174)),
    l = u + (side === 1 ? 0 : width),
    r = v - (side === 1 ? width : 0)
  w.panel(l, r, low, high, recessed + 0.004, tint, 'glass', 0.76, 1.025)
  const a = side === 1 ? r : u,
    b = side === 1 ? v : l
  w.panel(a, b, low, high, recessed + 0.056, darkTrim, 'metal')
  if (top) w.panel(l, r, high - 0.69, high, recessed + 0.036, 0x464c53, 'metal')
  if (!c.detail) return
  for (const x of [u, l, r, v]) {
    w.panel(x - 0.028, x + 0.029, low, high, recessed + 0.083, C.joint, 'metal')
  }
  const frameY = low + 0.63 * (high - low)
  w.trim(l, r, frameY, frameY + 0.053, recessed, recessed + 0.092, C.strip)
  w.trim(u, v, low, low + 0.079, recessed - 0.024, 0.063, 0x87959a)
  for (let k = 0; k < 6; k++) {
    const y = mixY(low, high, k / 6)
    w.panel(a, b, y + 0.079, y + 0.121, recessed + 0.077, 0x52606a, 'metal')
  }
  if ((i * 19 + floor * 11) % 37 === 2) {
    w.trim(l + 0.025, r - 0.025, low + 0.22, low + 0.35, recessed, 0.072, C.rail)
    w.panel(l + 0.035, r - 0.035, low + 0.347, frameY, recessed + 0.092, 0x708b9a, 'glass')
  }
}
const mixY = (a: number, b: number, t: number) => a + t * (b - a)

function tallRibbon(c: Craft, points: Ring, y: number, h: number, rows: number, balconies: number[]) {
  for (let i = 0; i < points.length - 1; i++) {
    const w = new Wall(c, points[i], points[i + 1]),
      balcony = balconies.includes(i)
    for (let k = 0; k < rows; k++) {
      const bottom = mixY(y, h, k / (rows + 0.12))
      const top = k === rows - 1 ? h : mixY(y, h, (k + 1) / (rows + 0.12))
      glazedBay(w, i, k, bottom, top, balcony, i === 0, i === points.length - 2, k === rows - 1)
    }
  }
}
function relief(c: Craft, w: Wall, mid: number, y: number) {
  // The seal is an original shallow relief of concentric rims and a stylised
  // cedar, not a copied photo or an embedded image of the university mark.
  const point = (x: number, dy: number, z: number): V => {
    const p = w.p(mid + x, z)
    return [p[0], y + dy, p[1]]
  }
  const normal: V = [w.n[0], 0, w.n[1]]
  const N = c.detail ? 46 : 24
  for (let k = 0; k < N; k++) {
    const arc = (u: number, r: number, d: number) =>
      point(Math.cos((u * 2 * Math.PI) / N) * r, Math.sin((u * 2 * Math.PI) / N) * r, d)
    c.face([point(0, 0, 0.181), arc(k, 1.978, 0.181), arc(k + 1, 1.978, 0.181)], 0x60737e, 'metal', normal)
    for (const rad of [1.79, 1.982])
      c.face(
        [
          arc(k, rad - 0.072, 0.218),
          arc(k, rad, 0.218),
          arc(k + 1, rad, 0.218),
          arc(k + 1, rad - 0.072, 0.218),
        ],
        0xe5e9e2,
        'metal',
        normal,
      )
  }
  c.beam(point(0, -1.39, 0.259), point(0, 1.43, 0.259), 0.088, 0.087, C.white)
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y0 = 1.27 - i * 0.51
      c.beam(
        point(0.051 * sign, y0, 0.261),
        point(sign * (0.78 + i * 0.076), y0 - 0.697, 0.261),
        0.112,
        0.109,
        C.white,
      )
    }
}

function endWindowBand(w: Wall, u: number, d: number, from: number, h: number, rows: number) {
  const span = (h - from) / rows,
    a = u - d / 2,
    b = u + d / 2
  w.trim(a - 0.087, b + 0.087, from + 0.52, h - 0.52, 0.018, 0.091, C.strip)
  for (let i = 0; i < rows; i++) {
    const low = from + i * span
    w.panel(a, b, low + 0.49, low + span - 0.084, 0.147, glass[(i * 3) % 7], 'glass', 0.61, 1.07)
    w.panel(a, b, low + 0.091, low + 0.49, 0.157, coal[(i + 4) % 5], 'metal')
    if (w.c.detail) {
      w.panel(u - 0.056, u + 0.055, low + 0.43, low + span - 0.093, 0.191, C.rail, 'metal')
      w.trim(a, b, low + span - 0.171, low + span - 0.099, 0.045, 0.214, C.silver)
    }
  }
}

function coastEnd(c: Craft, p: P, q: P, h: number, west: boolean) {
  const w = new Wall(c, p, q),
    width = w.length
  w.panel(0, width, podiumH, h, 0, west ? 0xacb4bd : stone)
  const slit = west ? width * 0.607 : width * 0.232
  endWindowBand(w, slit, width * 0.123, podiumH + 0.26, h - 0.22, 9)
  if (c.detail) {
    for (let i = 1; i < 19; i++) {
      const y = mixY(podiumH, h, i / 19)
      for (const [a, b] of [
        [0.1, slit - width * 0.068],
        [slit + width * 0.068, width - 0.1],
      ])
        w.panel(a, b, y, y + 0.028, 0.024, 0xc5c4bf, 'stone')
    }
    for (let j = 1; j < 11; j++) {
      const x = (j * width) / 11
      w.panel(x, x + 0.021, podiumH + 0.082, h - 0.098, 0.027, 0xc6c9c6)
    }
  }
  if (west) {
    const u = width * 0.792
    relief(c, w, u, h - 3.87)
    const letters = '华东师范大学'
    for (let i = 0; i < letters.length; i++) {
      const y = h - 7.85 - i * 2.885
      // A narrow relief shadow remains visible on the sunlit end wall.
      if (c.detail)
        c.label(
          w.p(u - 1.289, 0.134),
          w.p(u + 1.455, 0.134),
          y - 1.471,
          y + 1.281,
          letters[i],
          0x384652,
          true,
        )
      c.label(w.p(u - 1.36, 0.237), w.p(u + 1.36, 0.237), y - 1.37, y + 1.37, letters[i], 0xfbfaf4, true)
    }
  } else {
    w.panel(width * 0.485, width * 0.581, h - 4.16, h - 0.63, 0.074, 0x527284, 'glass')
    w.trim(width * 0.476, width * 0.59, h - 2.492, h - 2.26, 0, 0.192, C.pale)
  }
}

/** The School of Geographic Sciences identifies this marker as the 地理石.
 * Veins and face facets are original analytic geometry. */
function geographyStone(c: Craft, side: Wall) {
  const center = side.p(2.34, -1.44)
  const f = new Frame(c, center, -0.41)
  const profile: Ring = [
    [-0.59, 0.11],
    [-0.53, 1.48],
    [-0.47, 1.96],
    [-0.13, 2.42],
    [0.14, 2.36],
    [0.46, 1.99],
    [0.59, 1.25],
    [0.63, 0.12],
  ]
  const v = (i: number, d: number): V => f.xyz(profile[i][0], profile[i][1], d)
  const out: V = [f.z[0], 0, f.z[1]]
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length
    c.face(
      [v(i, 0.291), v(j, 0.291), f.xyz(0.04, 1.13, 0.378)],
      i % 3 === 2 ? 0x58616b : 0x555e68,
      'stone',
      out,
    )
    c.face([v(i, -0.269), f.xyz(-0.03, 1.14, -0.352), v(j, -0.269)], 0x535c68, 'stone', [
      -out[0],
      0,
      -out[2],
    ])
    c.face([v(i, -0.269), v(j, -0.269), v(j, 0.291), v(i, 0.291)], i % 2 ? 0x707983 : 0x48545f, 'stone', [
      profile[i][0] * f.x[0],
      profile[i][1] - 1.28,
      profile[i][0] * f.x[1],
    ])
  }
  const pt = (x: number, z: number) => f.p(x, z)
  for (const [i, letter] of ['地', '理'].entries()) {
    const y = 1.644 - i * 0.74
    c.label(pt(-0.282, 0.394), pt(0.288, 0.394), y - 0.287, y + 0.284, letter, 0x9e3830, true)
  }
  if (c.detail)
    for (let j = 0; j < 3; j++) {
      const strand: V[] = []
      for (let i = 0; i < 14; i++) {
        const y = 0.256 + i * 0.137
        const x =
          (j - 1) * 0.292 + 0.085 * Math.sin(i * 0.61 + j * 4.8) + 0.039 * Math.cos(i * 1.73 - j * 1.64)
        strand.push(f.xyz(x, y, 0.3825))
        if (i) c.beam(strand[i - 1], strand[i], 0.013, 0.016, 0x89979c, 'stone')
      }
    }
  c.cylinder(center, 1.01, 0.02, 0.17, 0x647355, 'stone', 16)
  if (c.detail)
    for (let i = 0; i < 11; i++) {
      const theta = i * 2.21
      const p = pt(0.89 * Math.cos(theta), 0.64 * Math.sin(theta))
      c.cylinder(p, 0.164, 0.13, 0.23 + 0.079 * Math.cos(i * 1.12), 0x577143, 'stone', 7)
    }
}

function coastPlantDeck(f: Frame, h: number) {
  const c = f.c
  for (const z of [-10.33, 1.41]) {
    f.box(-1.13, z, 56.43, 0.78, h + 0.145, h + 0.534, 0x818f8f)
    for (let k = 0; k < 14; k++) {
      const x = -27.41 + k * 3.94
      f.box(x, z, 0.14, 0.84, h + 0.51, h + 0.625, C.silver)
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = -22.89 + i * 6.247
    f.box(x, -7.16, 1.08, 6.27, h + 0.17, h + 0.89, 0xc8c5ba)
    f.box(x + 0.72, -7.12, 1.65, 3.02, h + 0.87, h + 1.22, 0xadb7b3)
    if (c.detail)
      for (let j = 0; j < 4; j++) {
        f.box(x + 0.74, -8.23 + j * 0.58, 1.62, 0.14, h + 1.205, h + 1.302, 0x738385)
      }
  }
  for (const z of [8.64, 10.25]) {
    f.box(9.62, z, 18.76, 0.832, h + 0.053, h + 0.65, 0xa9b0af)
    if (c.detail)
      for (let j = 0; j < 7; j++) f.box(1.65 + j * 2.4, z, 0.073, 0.913, h + 0.582, h + 0.734, C.silver)
  }
  // Small glazed housings and equipment banks around the service return.
  f.box(-2.34, 11.64, 8.22, 2.84, h + 0.11, h + 0.73, 0x687e89)
  for (let j = -3; j <= 3; j++) f.box(-2.34 + j * 1.143, 11.64, 0.077, 2.95, h + 0.711, h + 0.82, C.pale)
  for (const x of [-34.44, 30.54]) {
    for (let i = 0; i < 3; i++) f.box(x + i * 2.12, 0.702, 1.583, 1.41, h + 0.033, h + 1.227, C.concrete)
    f.box(x + 2.91, 0.723, 6.14, 0.171, h + 1.209, h + 1.289, 0x728287)
  }
  c.cylinder(f.p(28.02, -10.61), 0.039, h + 0.03, 46.5, 0xa4a7a1, 'metal', 7)
}

function towerA(c: Craft, place: Place) {
  const a = localRing(place)
  const south = folded(a[0], a[3], a[5], 17, 11)
  const north = folded(a[6], a[7], a[8], 11, 15)
  const shape: Ring = [...south, ...north]
  const h = place.height - 3.56
  const podium = a.map(p => [...p] as P)
  // Recess only the walls beneath the eastern overhang. The columns and full
  // projected volume stay inside the existing outer collision ring.
  podium[5] = mix(a[5], a[3], 0.169)
  podium[6] = mix(a[6], a[7], 0.16)
  c.solid(podium, -0.08, podiumH, 0x747e80, 'stone', grey, false)
  c.edge(podium, (p, q, i) => {
    const w = new Wall(c, p, q)
    if ([1, 3].includes(i)) return
    bandedGround(w, podiumH, i)
    if (i === 7) foyer(w, w.length * 0.601, 9.2, '河口海岸大楼 A楼', 1.75)
    if (i === 6) foyer(w, w.length * 0.543, 6.78, '', 1.27)
  })
  const east = new Wall(c, a[5], a[6])
  for (const u of [4.6, 12.94, 21.13, 29.31]) {
    east.box(u - 0.72, u + 0.72, 0.04, podiumH, -4.37, -2.9, 0xb9baa9)
    if (c.detail) east.trim(u - 0.62, u + 0.63, 0.17, podiumH - 0.37, -2.91, -2.86, 0xd4cfc0, 'stone')
  }
  geographyStone(c, east)
  c.cap(shape, podiumH, 0x9a9d95, 'stone', false)
  c.cap(shape, h, roof)
  tallRibbon(c, south, podiumH, h, 9, [17, 18, 19])
  tallRibbon(c, north, podiumH, h, 9, [10, 11])
  coastEnd(c, a[8], a[0], h, true)
  coastEnd(c, a[5], a[6], h, false)
  coping(c, shape, h, 0.73, stone)
  const f = new Frame(c, [0, 0], place.angle)
  coastPlantDeck(f, h)
  housing(f, -30.15, -5.73, 15.37, 7.58, h, 2.54)
  housing(f, 25.36, -5.11, 12.44, 7.11, h, 2.52)
  // Roof deck layout is fitted to the westward aerial. The repetitive
  // cylinders and risers remain simplified exterior forms.
  condensers(f, 24.85, 5.84, 7, 3, h, 2.15)
  condensers(f, -13.67, 5.68, 5, 2, h, 2.3)
  for (const x of [-37.35, -32.63, -20.1, -13.33, -7.92, -2.48, 2.94, 8.41, 13.82, 18.4, 35.81]) {
    const z = x < -28 || x > 31 ? 4.15 : -4.27
    swanNeck(f, x, z, h, 0.738, x < 0 ? 1 : -1)
    if (c.detail && x > -27 && x < 13) swanNeck(f, x + 0.45, z - 3.8, h, 0.625, -1)
  }
  f.box(0, -0.038, 73.7, 1.32, h + 0.23, h + 1.18, 0x989f9f)
  for (let i = 0; i < 9; i++) {
    const x = -33.8 + i * 8.4
    f.box(x, 1.85, 0.96, 5.4, h + 0.35, h + 1.177, C.silver)
    if (c.detail) f.box(x, -0.038, 0.114, 1.42, h + 1.12, h + 1.229, C.strip)
  }
  for (const z of [3.9, 6.25]) f.box(-30.17, z, 15.9, 1.93, h, h + 0.43, 0x536874)
  if (c.detail)
    for (let i = 0; i < 17; i++) f.box(-37.9 + i * 0.955, 5.06, 0.083, 4.72, h + 0.405, h + 0.504, 0xc4c8c6)
}

function towerB(c: Craft, place: Place) {
  const ring = localRing(place),
    h = place.height - 1.67
  c.solid(ring, -0.08, podiumH, 0x747d7e, 'stone', grey, false)
  c.edge(ring, (p, q, j) => {
    const w = new Wall(c, p, q)
    if (j !== 1) bandedGround(w, podiumH, j)
    if (j === 0) foyer(w, w.length * 0.47, 6.38, '河口海岸大楼 B楼', 1.43)
  })
  const line = (p: P, q: P, n: number): Ring => Array.from({ length: n + 1 }, (_, k) => mix(p, q, k / n))
  tallRibbon(c, line(ring[4], ring[0], 22), podiumH, h, 3, [])
  tallRibbon(c, line(ring[1], ring[3], 22), podiumH, h, 3, [])
  for (const [a, b, L] of [
    [ring[0], ring[1], 0.227],
    [ring[3], ring[4], 0.4],
  ] as [P, P, number][]) {
    const w = new Wall(c, a, b)
    w.panel(0, w.length, podiumH, h, 0.015, face)
    for (let k = 0; k < 3; k++) endWindowBand(w, w.length * L + k * 3.04, 2.12, podiumH + 0.25, h - 0.27, 3)
    if (c.detail)
      for (let i = 0; i < 9; i++)
        w.panel(0, w.length, podiumH + i * 1.24, podiumH + i * 1.24 + 0.025, 0.049, 0xcacac6)
  }
  c.cap(ring, h, 0xbfc2b8)
  c.cap(ring, podiumH, C.slate, 'stone', false)
  coping(c, ring, h, 0.65)
  const f = new Frame(c, [0, 0], place.angle)
  for (const x of [-25.06, -6.21, 23.91]) housing(f, x, -1.51, 7.55, 6.37, h, 1.14)
  condensers(f, 9.26, -6.91, 3, 2, h, 1.99)
  f.box(-3.23, 4.13, 57.64, 0.92, h + 0.051, h + 0.81, 0x939d9c)
  for (let i = 0; i < 10; i++) {
    f.box(-16.63 + i * 3.027, -7.65, 0.87, 1.23, h + 0.05, h + 0.435, 0x7b898b)
    f.box(-16.63 + i * 3.027, -7.65, 0.98, 1.31, h + 0.426, h + 0.53, C.silver)
  }
}

function gallery(c: Craft, place: Place) {
  const h = podiumH - 0.035
  const ordered = place.rings.map((_, k) => localRing(place, k)).sort((a, b) => b[0][0] - a[0][0])
  for (let k = 0; k < ordered.length; k++) {
    const ring = ordered[k]
    c.solid(ring, -0.08, h, grey, 'stone', roof, false)
    c.edge(ring, (p, q, j) => {
      if (j === 0 || j === 2) return
      const w = new Wall(c, p, q)
      bandedGround(w, h, 2 + j)
      if (j === 3 && k === 0) foyer(w, w.length * 0.54, 8.43, '河口海岸大楼', 2.35)
      if (j === 1 && k === 1) foyer(w, w.length * 0.47, 6.09, '', 1.09)
      if (j === 1 || j === 3) w.trim(0, w.length, h - 0.383, h - 0.17, 0.021, 0.238, 0x929b9a)
    })
    coping(c, ring, h, 0.432, 0x9ca5a8)
    const ctr = mix(mix(ring[0], ring[1], 0.5), mix(ring[2], ring[3], 0.5), 0.5)
    const f = new Frame(c, ctr, angleOf(ring[1], ring[2]) - Math.PI / 2)
    f.box(-1, -0.3, 5.46, 4.19, h + 0.022, h + 0.38, C.silver)
    for (let i = 0; i < 5; i++) f.box(-3.16 + i * 1.074, -0.25, 0.66, 3.02, h + 0.383, h + 0.47, 0x65777c)
    if (c.detail)
      for (let i = -2; i <= 2; i++) f.box(3.51, i * 2.057, 1.105, 1.18, h + 0.02, h + 0.373, panel)
  }
}

export function coast(c: Craft, place: Place) {
  if (place.id === 'w539852471') towerA(c, place)
  else if (place.id === 'w539852472') towerB(c, place)
  else gallery(c, place)
}
