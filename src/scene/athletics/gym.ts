import { Batch, type P, type V } from './batch'
import { white } from './venue'

const stone = 0xd6c7aa,
  ceramic = 0xe2d8bf,
  grey = 0xc6cbc3
const dark = 0x44585e,
  zinc = 0x829192,
  edge = 0xcad0c9
const pane = [0x516d7d, 0x537383, 0x628392, 0x698696, 0x527383]

/** Ribbon windows on the curved sandstone wing.
 * p -> q follows the clockwise OSM perimeter with positive Z south. */
function strip(b: Batch, p: P, q: P, levels: number, step = 3.9, top = true) {
  const dx = q[0] - p[0],
    dz = q[1] - p[1],
    w = Math.hypot(dx, dz)
  if (w < 2) return
  const ca = dx / w,
    sa = dz / w,
    a = Math.atan2(dz, dx)
  const pt = (u: number, y: number, v: number): V => [p[0] + ca * u - sa * v, y, p[1] + sa * u + ca * v]
  const bay = Math.max(1, Math.round(w / 5.45)),
    pitch = w / bay
  for (let k = 0; k < levels; k++) {
    const pos = 0.99 + k * step,
      h = k === 0 ? 2.36 : 1.77
    const low = pos + 0.16
    for (let j = 0; j < bay; j++) {
      const x0 = j * pitch + 0.38,
        x1 = (j + 1) * pitch - 0.38,
        col = pane[(k + j * 7) % 5]
      b.quad(
        pt(x0, low, 0.043),
        pt(x1, low, 0.043),
        pt(x1, low + h, 0.043),
        pt(x0, low + h, 0.043),
        col,
        'glass',
      )
      if (!b.lod) continue
      b.box(...pt((x0 + x1) / 2, low - 0.031, 0.1), x1 - x0 + 0.12, 0.102, 0.24, zinc, 'metal', a)
      b.box(...pt((x0 + x1) / 2, low + h - 0.06, 0.13), x1 - x0 + 0.13, 0.13, 0.26, ceramic, 'stone', a)
      for (let m = 0; m <= 3; m++)
        b.box(...pt(x0 + ((x1 - x0) * m) / 3, low + h / 2, 0.085), 0.061, h, 0.093, edge, 'metal', a)
      b.box(...pt((x0 + x1) / 2, low + h * 0.69, 0.075), x1 - x0, 0.075, 0.068, edge, 'metal', a)
    }
    if (b.lod) b.box(...pt(w / 2, pos - 0.52, 0.042), w, 0.053, 0.071, 0xbcb39e, 'stone', a)
  }
  if (top) b.box(...pt(w / 2, levels * step + 0.47, 0.14), w + 0.095, 0.21, 0.57, grey, 'stone', a)
}

function roofEquipment(b: Batch, x: number, y: number, z: number, n: number) {
  for (let k = 0; k < n; k++) {
    const xx = x + k * 2.04
    b.box(xx, y + 0.16, z, 1.91, 0.3, 1.63, 0x707d78, 'metal')
    b.box(xx, y + 0.72, z, 1.72, 1.09, 1.38, 0xb8beb2, 'metal')
    if (b.lod) {
      for (let m = 0; m < 6; m++)
        b.box(xx, y + 0.39 + 0.142 * m, z + 0.696, 1.53, 0.056, 0.063, 0x757f77, 'metal')
      b.bar([xx, y + 1.23, z], [xx, y + 1.395, z], 0.52, dark, 9)
      b.box(xx, y + 1.38, z, 0.7, 0.024, 0.7, dark, 'metal')
      for (let m = 0; m < 6; m++)
        b.box(xx - 0.38 + m * 0.15, y + 1.426, z, 0.019, 0.018, 0.75, grey, 'metal')
    }
  }
}

/** Main indoor sports hall. Three folded metal roof bays and glazed east gable
 * follow the skyline behind the grandstand in the university's 2024 photographs. */
function courtsHall(b: Batch) {
  const front = 69.77,
    x0 = 29.24,
    backX = 28.9,
    north = -384.7,
    south = -320.31
  const length = south - north,
    bay = length / 3
  b.box(49.25, 6.51, -352.54, 40.45, 13.02, 64.06, stone, 'stone', 0, false)
  b.box(49.2, 3.23, -352.45, 40.67, 0.53, 64.38, grey)
  b.box(49.2, 11.4, -352.45, 40.74, 0.58, 64.32, ceramic)
  // Slight upward flare of the eastern curtain wall.
  const fac = (z: number, y: number, extra = 0): V => [front - 0.214 + 0.079 * (y - 4) + extra, y, z]
  const roof = (u: number, k: number): V => [x0 + 41.49 * u, 17.34 + (k % 2) * 1.83, north + (k * bay) / 2]
  for (let p = 0; p < 3; p++) {
    const z = north + bay * p,
      z2 = z + bay
    const a = roof(0, p * 2),
      c = roof(0, p * 2 + 1),
      e = roof(0, p * 2 + 2)
    b.quad(a, c, roof(1, p * 2 + 1), roof(1, p * 2), 0xb2bfc4, 'metal')
    b.quad(c, e, roof(1, p * 2 + 2), roof(1, p * 2 + 1), 0xc5ced0, 'metal')
    b.tri(a, c, e, 0xa3a99e)
    b.tri(fac(z, 17.34), fac(z + bay / 2, 19.17), fac(z2, 17.34), 0x507181, 'glass')
    for (let j = 0; j < 2; j++) {
      const l = p * 2 + j
      b.bar(roof(0, l), roof(1, l), 0.103, zinc, 4)
      b.bar(roof(1, l), roof(1, l + 1), 0.189, edge, 4)
      if (b.lod) {
        for (let m = 1; m <= 21; m++) b.bar(roof(m / 22, l), roof(m / 22, l + 1), 0.026, 0xb7c2c2)
      }
    }
    for (let k = 0; k < 6; k++) {
      const v0 = z + (k * bay) / 6,
        v1 = z + ((k + 1) * bay) / 6
      for (let j = 0; j < 3; j++) {
        const y = 4.12 + j * 4.37
        b.quad(
          fac(v0, y),
          fac(v0, y + 4.37),
          fac(v1, y + 4.37),
          fac(v1, y),
          pane[(p * 15 + k + j) % 5],
          'glass',
        )
        if (b.lod) {
          b.bar(fac(v0, y, 0.075), fac(v0, y + 4.36, 0.075), 0.084, edge)
          b.bar(fac((v0 + v1) / 2, y, 0.057), fac((v0 + v1) / 2, y + 4.36, 0.057), 0.048, 0x9aaeb3)
          b.bar(fac(v0, y + 3.51, 0.08), fac(v1, y + 3.51, 0.08), 0.024, grey)
        }
      }
      if (b.lod) b.bar(fac(v0, 4.23, 0.18), fac(v0, 17.17, 0.18), 0.041, 0xa7b7b9)
    }
    // Main supports cast shadows across the recessed entrance level.
    b.box(69.59, 2.0, z + 0.52, 0.52, 4.0, 0.81, ceramic)
    b.box(69.53, 1.83, z + bay / 2, 0.11, 2.54, bay - 1.82, 0x465f65, 'glass')
    if (b.lod)
      for (let k = 1; k < 9; k++) b.box(69.64, 1.83, z + (bay * k) / 9, 0.11, 2.56, 0.124, grey, 'metal')
    for (const yy of [4.12, 8.49, 12.86, 17.29])
      b.box(fac(0, yy, 0.127)[0], yy, z + bay / 2, 0.21, 0.154, bay + 0.1, edge, 'metal')
    b.bar(fac(z + 0.12, 4.08, 0.15), fac(z + 0.12, 17.33, 0.15), 0.15, 0xd1d5d1)
  }
  b.box(28.84, 15.04, -352.49, 0.68, 4.64, 64.52, 0xd4c5a8)
  for (const s of [north, south]) {
    const n = s === north ? -1 : 1
    b.box(49.56, 14.88, s, 41.27, 4.91, 0.34, 0x7995a1, 'glass')
    b.box(49.56, 17.32, s, 41.48, 0.25, 0.89, grey, 'metal')
    b.box(49.56, 13.01, s + 0.22 * n, 41.34, 0.19, 0.34, edge, 'metal')
    for (let k = 0; k <= 11; k++) {
      const x = 29.34 + 3.7 * k
      b.box(x, 15.15, s + 0.24 * n, 0.142, 4.19, 0.13, edge, 'metal')
      if (b.lod) b.box(x, 10.36, s + 0.22 * n, 0.093, 1.98, 0.09, grey, 'metal')
    }
    b.box(49.5, 10.24, s + 0.09 * n, 36.91, 1.86, 0.21, 0x64818a, 'glass')
    if (s === south) {
      for (const j of [-1, 1]) {
        const x = 49.35 + j * 18.22
        b.box(x, 6.49, s + 0.07, 3.35, 12.92, 0.62, ceramic)
      }
      b.box(49.44, 5.68, s + 0.11, 31.72, 1.73, 0.29, clearGlass, 'glass')
      b.box(49.44, 1.79, s + 0.09, 32.16, 2.13, 0.31, dark, 'glass')
      b.box(49.5, 3.23, s + 0.18, 33.6, 0.34, 0.74, ceramic)
      for (let j = -4; j <= 4; j++) {
        b.box(49.44 + j * 3.86, 1.63, s + 0.37, 0.32, 3.22, 0.4, ceramic)
        if (b.lod) b.box(49.44 + j * 3.86, 5.7, s + 0.29, 0.13, 1.73, 0.128, railTone, 'metal')
      }
    }
  }
  // Thin light fascia along both soffits.
  for (const x of [backX, front]) b.box(x, 12.83, -352.5, 0.49, 0.25, 64.51, zinc, 'metal')
}
const clearGlass = 0x63838e,
  railTone = 0xa9b4b3

/**
 * The campus drone view shows four offset upper boxes. Their silver-blue panels
 * are individual staggered strips. This is a facade treatment, not a projected image.
 */
function southHallFront(b: Batch) {
  const projected: [number, number, number][] = [
    [17.82, 29.23, -322.72],
    [29.45, 38.87, -318.97],
    [39.24, 52.38, -319.79],
    [54.29, 70.15, -318.39],
  ]
  const blues = [0x7c9eb1, 0xa3c0cd, 0xa0b9c3, 0x819fae, 0xaac2c8, 0x8cabb7, 0x9ebcca, 0x8daab6]
  const rail = 0x424f5a
  for (const [j, [left, right, z]] of projected.entries()) {
    const span = right - left,
      mid = (left + right) * 0.5
    const low = 4.29 + (j === 3 ? 0.36 : 0),
      high = 17.43 + (j === 1 ? 0.13 : 0)
    const depth = j === 0 ? 12.2 : 10.67
    b.box(mid, (low + high) / 2, z - depth * 0.5, span, high - low, depth, rail, 'metal')
    b.box(mid, low - 0.048, z - 0.23, span + 0.055, 0.18, 0.61, 0x66828e, 'metal')
    b.box(mid, high + 0.13, z - depth * 0.5, span + 0.074, 0.26, depth + 0.31, 0xd7dbd7, 'metal')
    b.box(mid, high + 0.261, z - 0.24, span + 0.06, 0.12, 0.57, 0xe0e3da, 'metal')
    const cols = Math.round(span / (b.lod ? 0.545 : 0.905)),
      w = span / cols
    for (let i = 0; i < cols; ++i) {
      const x0 = left + i * w + 0.019,
        x1 = left + (i + 1) * w - 0.012
      const offset = (i % 2) * 1.083 + ((j + i) % 3) * 0.095
      for (let m = -1; m <= 6; m++) {
        const y0 = Math.max(low + 0.047, low + 0.046 + m * 2.25 + offset)
        const y1 = Math.min(high - 0.02, low + 0.038 + (m + 1) * 2.25 + offset)
        if (y1 - y0 < 0.034) continue
        const stripe = (i + 3 * m + 22 * j + 9) % 11
        const dark = stripe === 1 || stripe === 7
        const color = dark ? 0x355870 : blues[(i * 3 + 7 * m + 5 * j + 24) % blues.length]
        const face = z + 0.032 + 0.022 * (stripe % 3)
        b.quad(
          [x0, y0, face],
          [x1, y0, face],
          [x1, y1, face],
          [x0, y1, face],
          color,
          dark ? 'glass' : 'metal',
        )
      }
      if (b.lod && i % 3 === 0)
        b.box(x0, (low + high) * 0.5, z + 0.012, 0.036, high - low, 0.162, 0x638190, 'metal')
    }
    // The deep corners read as dark slots between the four projecting volumes.
    for (const side of [left, right]) {
      b.box(side, (low + high) * 0.5, z - 0.27, 0.091, high - low, 0.64, 0x526e7b, 'metal')
      if (b.lod) b.box(side, low + 0.1, z - 0.57, 0.17, 0.15, 1.15, 0x506471, 'metal')
    }
    if (b.lod)
      for (let m = 0; m < 6; m++)
        b.box(
          left + ((m + 0.5) * span) / 6,
          high + 0.289,
          z - depth * 0.5,
          0.041,
          0.057,
          depth,
          0xbec7c8,
          'metal',
        )
  }
  b.box(53.33, 10.83, -319.91, 1.91, 13.21, 0.31, 0x354c59, 'metal')
  // The eastern third of the facade has horizontal visor windows under the
  // first roof fold. The northern glazed bays remain visible behind the stand.
  const x = 70.665,
    from = -340.78,
    to = -320.05,
    w = to - from
  b.box(x, 10.64, (from + to) / 2, 0.33, 11.43, w, 0xc9cfd0, 'metal')
  for (const y of [8.1, 12.38]) {
    b.box(x + 0.174, y, (from + to) / 2, 0.043, 1.22, w - 2.16, 0x455e6f, 'glass')
    b.box(x + 0.21, y - 0.67, (from + to) / 2, 0.115, 0.094, w - 1.98, 0x95a5ab, 'metal')
    if (b.lod)
      for (let j = 0; j < 15; j++)
        b.box(x + 0.202, y, from + 1.25 + (j * (w - 2.5)) / 14, 0.053, 1.19, 0.047, 0x80919a, 'metal')
  }
  for (const zz of [from, to]) b.box(x - 0.53, 10.67, zz, 1.3, 11.46, 0.105, 0x506774, 'metal')
  b.box(x - 0.6, 4.87, (from + to) / 2, 1.49, 0.22, w, 0x86929a, 'metal')
}

function curvedFacade(b: Batch, pts: P[]) {
  for (let k = 16; k <= 20; k++) {
    const a = pts[k],
      q = pts[k + 1],
      len = Math.hypot(q[0] - a[0], q[1] - a[1])
    const angle = Math.atan2(q[1] - a[1], q[0] - a[0])
    const nx = Math.cos(angle),
      nz = Math.sin(angle)
    const at = (d: number, y: number, off: number): V => [
      a[0] + nx * d - nz * off,
      y,
      a[1] + nz * d + nx * off,
    ]
    const n = Math.max(3, Math.round(len / 3.7)),
      dx = len / n
    for (let i = 0; i < n; i++) {
      const s = dx * i
      b.box(...at(s, 6.16, 0.201), 0.455, 12.27, 0.43, 0xc7b69d, 'stone', angle, false)
      for (let row = 0; row < 3; row++) {
        const y = row * 3.96 + 0.54
        b.quad(
          at(s + 0.247, y, 0.054),
          at(s + dx - 0.247, y, 0.054),
          at(s + dx - 0.247, y + 3.39, 0.054),
          at(s + 0.247, y + 3.39, 0.054),
          0x52727f,
          'glass',
        )
        if (b.lod) {
          b.box(...at(s + dx / 2, y + 1.7, 0.11), 0.094, 3.36, 0.113, 0xa5b1b0, 'metal', angle)
          b.box(...at(s + dx / 2, y + 2.54, 0.12), dx - 0.48, 0.081, 0.093, 0x9ca7a5, 'metal', angle)
        }
      }
    }
    for (const y of [4.12, 8.05, 12.11])
      b.box(...at(len / 2, y, 0.175), len + 0.045, 0.38, 0.39, 0xd3c5ae, 'stone', angle)
    b.box(...at(len / 2, 12.56, 0.21), len + 0.072, 0.21, 0.49, 0xaaa89c, 'metal', angle)
  }
}

function stairs(b: Batch) {
  const middle = 5.97,
    lower = -323.4,
    count = 20,
    tread = 0.374,
    rise = 0.158,
    h = count * rise
  // Broad south entrance, splayed treads and ochre safety nosing.
  const side = (j: number) => 6.98 - j * 0.067
  for (let i = 0; i < count; i++) {
    const width = 2 * side(i)
    const z = lower - (i + 0.5) * tread,
      y = (i + 1) * rise
    b.box(middle, y / 2, z, width, y, tread + 0.006, i % 2 ? 0xc0b7a5 : 0xb4af9d, 'stone', 0, false)
    if (b.lod) b.box(middle, y - 0.003, z + tread * 0.495, width + 0.015, 0.032, 0.063, 0xddd7c8, 'stone')
  }
  b.box(middle, h * 0.5, -333.21, 11.5, h, 4.75, 0xccc5b2, 'stone', 0, false)
  for (const s of [-1, 1]) {
    const lowerPost: V = [middle + s * side(0), 0.18, lower - 0.134]
    const upperPost: V = [middle + s * side(count), h + 0.05, lower - count * tread]
    const pos = (u: number, dy: number): V => [
      lowerPost[0] + (upperPost[0] - lowerPost[0]) * u,
      lowerPost[1] + (upperPost[1] - lowerPost[1]) * u + dy,
      lowerPost[2] + (upperPost[2] - lowerPost[2]) * u,
    ]
    b.bar(lowerPost, upperPost, 0.13, 0xd6ae48, 4)
    for (let i = 0; i <= 8; i++) b.bar(pos(i / 8, 0), pos(i / 8, 1.05), 0.037, railTone)
    for (const y of b.lod ? [0.26, 0.52, 0.78, 1.05] : [1.05]) {
      b.bar(pos(0, y), pos(1, y), 0.027, railTone)
      b.bar(pos(1, y), [upperPost[0], h + y + 0.05, -335.35], 0.027, railTone)
    }
    if (b.lod) {
      // Double globes either side of the staircase and entrance landing.
      const x = middle + s * 5.77,
        z = -331.8
      b.bar([x, h, z], [x, h + 3.09, z], 0.057, railTone, 8)
      for (const d of [-1, 1]) {
        b.bar([x, h + 2.55, z], [x + d * 0.26, h + 2.83, z], 0.029, railTone)
        const p = h + 2.8 + (d + 1) * 0.052
        b.bar([x + d * 0.26, p, z], [x + d * 0.26, p + 0.09, z], 0.11, white, 10, 'flood', 0.185)
        b.bar([x + d * 0.26, p + 0.09, z], [x + d * 0.26, p + 0.29, z], 0.185, white, 10, 'flood', 0.144)
        b.bar([x + d * 0.26, p + 0.29, z], [x + d * 0.26, p + 0.37, z], 0.144, white, 10, 'flood', 0.018)
      }
    }
  }
}

function entrance(b: Batch) {
  const x = 5.98,
    z = -335.23
  b.box(x, 8.002, z - 0.72, 22.96, 15.96, 0.98, 0x9aaaae)
  for (let m = 0; m < 21; m++) {
    const xx = x - 10.67 + m * 1.067
    for (let j = 0; j < 5; j++) {
      const y = 1.64 + j * 3.105
      const top = [0x7498aa, 0x88a7b5, 0x82a2ae]
      b.box(xx, y, z, 1.058, 3.095, 0.135, top[(m * 17 + j * 11) % 3], 'glass')
    }
    if (b.lod) b.box(xx + 0.517, 7.98, z + 0.128, 0.037, 15.85, 0.13, 0xafc2c5, 'metal')
  }
  for (let j = 0; j <= 5; j++) b.box(x, 0.09 + 3.105 * j, z + 0.07, 22.55, 0.116, 0.291, 0x95a9b1, 'metal')
  b.box(x, 15.91, z + 0.22, 23.82, 0.184, 0.54, edge, 'metal')
  b.box(x, 4.63, z + 0.169, 8.18, 2.91, 0.26, 0x416071, 'glass')
  for (let k = -3; k <= 3; k++) b.box(x + k * 1.34, 4.63, z + 0.34, 0.117, 2.91, 0.096, grey, 'metal')
  b.box(x, 6.21, z + 0.91, 9.12, 0.15, 2.03, 0x83a8af, 'glass')
  for (let m = -4; m <= 4; ++m) {
    b.box(x + m * 1.084, 6.16, z + 0.95, 0.061, 0.15, 2.04, zinc, 'metal')
    if (m % 2 === 0)
      b.bar([x + m * 1.084, 6.32, z + 1.87], [x + m * 1.084, 7.14, z + 0.13], 0.023, railTone)
  }
  b.box(x, 6.25, z + 1.989, 9.24, 0.123, 0.103, railTone, 'metal')
  for (const s of [-1, 1]) {
    b.box(x + s * 11.38, 8.0, z + 0.075, 0.74, 16, 0.48, 0xadbec4, 'metal')
    b.box(x + s * 4.11, 4.64, z + 0.29, 0.27, 3.13, 0.22, edge, 'metal')
  }
  if (b.lod && (typeof document !== 'undefined' || typeof self !== 'undefined')) {
    // Slightly offset backing letters make the raised type readable in sunlight.
    for (const pass of [0, 1]) {
      const ox = pass === 1 ? 0 : 0.046,
        y = pass === 1 ? 7.17 : 7.116,
        zz = z + 0.275 + pass * 0.038
      b.quad(
        [x - 3.91 + ox, y - 0.45, zz],
        [x + 3.91 + ox, y - 0.45, zz],
        [x + 3.91 + ox, y + 0.45, zz],
        [x - 3.91 + ox, y + 0.45, zz],
        pass ? 0xf8f7f1 : 0x405669,
        'letters',
        [
          [0, 0.5],
          [1, 0.5],
          [1, 1],
          [0, 1],
        ],
      )
    }
  }
  stairs(b)
}

export function gymnasium(b: Batch, gym: { center: P; rings: P[][][] }) {
  // OSM w288190702 is a single connected shell. Its west perimeter and
  // square northern returns are read directly from the campus snapshot.
  b.frame()
  const pts = gym.rings[0][0] as P[]
  const expected =
    pts.length === 27 && Math.abs(pts[0][0] - 14.6) < 0.35 && Math.abs(pts[5][0] - 69.9) < 0.35
  if (!expected) {
    // A changed footprint needs new control points. Retain the real outline until re-survey.
    b.prism(pts, 0.03, 13.75, stone, grey)
    for (let i = 0; i < pts.length; i++) strip(b, pts[i], pts[(i + 1) % pts.length], 3)
    return
  }
  const arcWing: P[] = [...pts.slice(12, 22), [-23, -353], [-10, -371], [4, -383]]
  const infill: P[] = [
    pts[21],
    pts[22],
    pts[23],
    pts[24],
    pts[25],
    [17.65, -335.36],
    [17.79, -385],
    [-13, -385],
  ]
  const main: P[] = [
    pts[7],
    pts[8],
    pts[9],
    pts[10],
    pts[11],
    pts[12],
    pts[13],
    [-12.3, -390],
    [-9.4, -376.6],
    [59.68, -377.1],
  ]
  const wing: P[] = [
    [17.59, -323.51],
    pts[1],
    [28.93, -318.67],
    [30.12, -318.78],
    [30.3, -385],
    [17.58, -385],
  ]
  b.prism(pts, -0.06, 0.103, 0xacaaa1, 0xc3c0b3)
  b.prism(arcWing, 0.025, 12.49, stone, 0xabb8b4)
  b.prism(infill, 0.029, 11.85, 0xd7cbb6, 0xafb6b2)
  b.prism(main, 0.027, 13.22, stone, 0xadb5b1)
  b.prism(wing, 0.034, 15.98, ceramic, 0xafb5b0)
  for (let i = 12; i < 16; i++) strip(b, pts[i], pts[i + 1], 3)
  curvedFacade(b, pts)
  for (let i = 21; i < 25; i++) strip(b, pts[i], pts[i + 1], 3, 3.71)
  for (let i = 7; i < 12; i++) strip(b, pts[i], pts[i + 1], 3, 4.16)
  strip(b, wing[0], wing[1], 4, 3.88)
  strip(b, wing[5], wing[0], 4, 3.88)
  // Short, southwest teaching wing. Its footprint has a separate diagonal return.
  b.prism(
    [pts[21], pts[22], pts[23], pts[24], [-19.22, -345.17], [-29.45, -349.26]],
    11.84,
    12.82,
    ceramic,
    grey,
  )
  if (b.lod) {
    // Raised edge flashing, ventilation slots and drainage lines on the lower flat roofs.
    for (const [ring, level] of [
      [arcWing, 12.49],
      [main, 13.22],
      [wing, 15.98],
      [infill, 11.85],
    ] as [P[], number][]) {
      for (let i = 0; i < ring.length; ++i) {
        const [x, z] = ring[i],
          [xx, zz] = ring[(i + 1) % ring.length]
        const angle = Math.atan2(zz - z, xx - x),
          L = Math.hypot(xx - x, zz - z)
        b.box((x + xx) / 2, level + 0.165, (z + zz) / 2, L, 0.35, 0.215, 0xc8c9bf, 'stone', angle)
        b.box((x + xx) / 2, level + 0.368, (z + zz) / 2, L + 0.04, 0.079, 0.285, 0x849194, 'metal', angle)
      }
    }
    for (let i = 0; i < 9; i++) b.box(2.4 + i * 6.54, 13.29, -392.2, 0.098, 0.121, 20.15, 0x839598, 'metal')
    for (let i = 0; i < 3; i++) b.box(20.45 + i * 3.94, 16.043, -348, 0.09, 0.113, 47.9, 0x8a9998, 'metal')
    // Paved approach from the last stair to the pedestrian frontage.
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 4; j++)
        b.tile(
          -1.85 + i * 1.74,
          -322.66 + j * 1.35,
          1.735,
          1.345,
          0.091,
          (i + j) % 3 === 0 ? 0xc1bfb3 : 0xc9c6ba,
        )
  }
  // Split the northern perimeter into metal-capped ribs and clerestory rooflights.
  for (let i = 16; i < 20; i++) {
    const a = pts[i],
      d = pts[i + 1]
    const x = (a[0] + d[0]) / 2,
      z = (a[1] + d[1]) / 2,
      angle = Math.atan2(d[1] - a[1], d[0] - a[0])
    const qx = x + Math.sin(angle) * 8.1,
      qz = z - Math.cos(angle) * 8.1
    b.box(qx, 12.68, qz, 5.6, 0.34, 6.2, 0x82989e, 'metal', angle)
    if (b.lod)
      for (let j = -2; j <= 2; j++)
        b.box(
          qx + j * Math.cos(angle),
          12.89,
          qz + j * Math.sin(angle),
          0.067,
          0.11,
          6.12,
          edge,
          'metal',
          angle,
        )
  }
  // Recessed hall behind the glazed entry and skylight between the two main volumes.
  b.box(5.85, 13.76, -355.61, 22.47, 3.9, 39.15, 0xc8c8b9, 'stone')
  b.box(5.82, 15.91, -355.6, 22.9, 0.4, 39.35, 0xa1b3b3, 'metal')
  b.box(5.7, 16.24, -353.72, 8.87, 0.32, 23.67, 0x7599a3, 'glass')
  for (let m = 0; m <= 9; m++) b.box(5.7, 16.47, -365.43 + m * 2.61, 9.02, 0.15, 0.13, edge, 'metal')
  roofEquipment(b, 8.54, 16.12, -337.5, 4)
  roofEquipment(b, 20.55, 15.99, -370, 4)
  roofEquipment(b, 30.56, 13.23, -396.9, 6)
  courtsHall(b)
  southHallFront(b)
  entrance(b)
}
