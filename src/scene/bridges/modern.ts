import { BASE, POND, railPlan, type XYZ } from './alignment'
import { Bridge, asphalt, edge, iron, paleYellow, stone, white, type Surface } from './fabric'
import { WAVE_ID } from './waterfront-plan'

const warmGranite = 0xc3bcb0

const dark = 0x515654
const planks = 0xa18365
const paintedSteel = 0x494643
const jianchuan = new Set(['w130799675', 'w130799677'])
const hongmei = new Set(['w131648482', 'w424752993'])

function bearings(b: Bridge, start: number, end: number, half: number, deep: number): void {
  const length = end - start
  if (length < 4) return
  const wide = half > 8
  const centerSpan = Math.min(10, length * 0.52)
  for (const s of [(start + end - centerSpan) / 2, (start + end + centerSpan) / 2]) {
    const y = b.level(s) - deep
    const n = wide ? Math.ceil(half / 2.4) : half >= 3.5 ? 2 : 1
    const step = (half * 2 - 1.1) / n
    const z = Math.min(0.59, step * 0.34)
    if (b.detail) {
      b.box(s - 0.62, s + 0.62, -half + 0.35, half - 0.35, y - 0.27, y - 0.015, 0x8f8f87)
    }
    for (let j = 0; j < n; ++j) {
      const p = step * (j - (n - 1) / 2)
      b.box(s - 0.49, s + 0.49, p - z, p + z, POND - 0.95, y + 0.07, 0xa29f96)
      if (b.detail) {
        b.box(s - 0.54, s + 0.54, p - z - 0.045, p + z + 0.045, POND - 0.14, POND + 0.16, 0x817f70)
        b.box(s - 0.58, s + 0.58, p - z - 0.13, p + z + 0.13, y - 0.39, y - 0.26, 0x969289)
      }
    }
  }
}

function structure(b: Bridge, city: boolean, path: boolean, plaza: boolean): void {
  const { length, half, wet } = b.line
  const thickness = plaza ? 0.52 : path ? 0.27 : 0.38
  const cuts = b.stations
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      c = cuts[i]
    const u = b.level(a),
      v = b.level(c)
    b.prism(
      a,
      c,
      -half,
      half,
      u - thickness,
      v - thickness,
      u,
      v,
      city ? 0x959894 : 0x9c9a91,
      'concrete',
      (i === 1 ? 1 : 0) + (i === cuts.length - 1 ? 2 : 0),
      false,
    )
  }
  bearings(b, wet[0], wet[1], half, thickness)
  if (!b.detail) return
  const [start, end] = wet
  // Abutments return to the bank at the waterline. The girder ends sit inside them.
  for (const s of [start, end]) {
    const u = Math.max(0, s - 0.48),
      v = Math.min(length, s + 0.48)
    b.box(u, v, -half + 0.18, half - 0.18, POND - 0.52, b.level(s) - thickness + 0.06, 0x8f9086)
  }
  for (const q of [-1, 1]) {
    const pos = q * (half - 0.42)
    const a = Math.max(0, start - 0.44),
      c = Math.min(length, end + 0.44)
    b.sweep(a, c, pos - 0.12, pos + 0.12, -thickness - 0.135, -thickness + 0.03, dark)
    b.sweep(a, c, q * half - 0.028, q * half + 0.028, -0.135, -0.05, 0xbab6a9)
  }
}

function approach(b: Bridge, material: Surface, color: number, lo: number, hi: number): void {
  const { length } = b.line
  // Tie-in from the road's 0.06 m surface to the bridge's 0.085 m end.
  const y = 0.061
  for (const side of [0, 1]) {
    const s = side === 0 ? -0.26 : length
    const a = side === 0 ? y : BASE,
      c = side === 0 ? BASE : y
    b.face(material, color, [
      [s, a, lo],
      [s, a, hi],
      [s + 0.26, c, hi],
      [s + 0.26, c, lo],
    ])
  }
}

function stripe(b: Bridge, pos: number, length: number, line = white, thick = 0.105): void {
  b.strip(0, length, pos - thick / 2, pos + thick / 2, 0.011, line, 'paint')
}

function dashed(b: Bridge, pos: number, length: number, light: number): void {
  const n = Math.max(1, Math.round(length / 5.3))
  for (let i = 0; i < n; i++) {
    const s = (length * (i + 0.5)) / n
    const half = Math.min(1.16, (length / n) * 0.35)
    b.strip(s - half, s + half, pos - 0.055, pos + 0.055, 0.014, light, 'paint')
  }
}

function surface(
  b: Bridge,
  city: boolean,
  walk: boolean,
  foot: boolean,
  axis: boolean,
  grove: boolean,
): void {
  const { length, half, deck } = b.line
  if (grove) {
    // The path across the island is planked transversely, with darker wood stringers.
    b.strip(0, length, -half, half, 0, 0x806251, 'timber')
    for (const sign of [-1, 1]) {
      const x = (half - 0.216) * sign
      b.sweep(0.03, length - 0.03, x - 0.071, x + 0.071, -0.016, 0.037, 0x654c3d, 'timber')
    }
    for (const x of [0, length - 0.363]) b.strip(x, x + 0.363, -half, half, 0.012, 0xaaa594, 'paving')
    return
  }
  if (walk || foot) {
    if (deck.id === WAVE_ID) {
      b.strip(0, length, -half, half, 0, 0xc5c1b6, 'concrete')
      b.strip(0, length, -half * 0.538, half * 0.538, 0.007, 0x707073, 'asphalt')
      return
    }
    const kind = foot ? 'timber' : 'paving'
    const tone = foot ? planks : 0xbcbcb0
    b.strip(0, length, -half, half, 0, tone, kind)
    if (b.detail && foot)
      for (const q of [-1, 1]) {
        const at = (half - 0.4) * q
        b.sweep(0, length, at - 0.055, at + 0.055, -0.008, 0.012, 0x876f55, 'timber')
      }
    return
  }
  const shoulder = axis ? 1.48 : city ? 0.3 : 0.64
  const drive = half - shoulder
  b.strip(0, length, -drive, drive, 0, asphalt, 'asphalt')
  approach(b, 'asphalt', asphalt, -drive, drive)
  for (const q of [-1, 1]) {
    const l = q > 0 ? drive : -half,
      r = q > 0 ? half : -drive
    b.strip(0, length, l, r, 0, axis ? edge : stone, 'paving')
    if (b.detail && shoulder > 0.4) {
      const c = (drive + 0.063) * q
      b.sweep(0.01, length - 0.01, c - 0.063, c + 0.063, -0.005, 0.03, 0xb1b0a8)
    }
    if (half > 2.8) stripe(b, (drive - 0.22) * q, length, white, axis ? 0.115 : 0.09)
  }
  if (deck.divided) {
    b.sweep(0, length, -0.32, 0.32, -0.018, 0.19, 0xb1afa7, 'concrete', 3.2)
    dashed(b, -half / 2, length, white)
    dashed(b, half / 2, length, white)
  } else if (city && half >= 4.5) {
    // Jianchuan's two ways each carry two OSM lanes. Lianhua w130799685
    // carries four in total. Hongmei's one-way decks have estimated striping.
    if (jianchuan.has(deck.id)) dashed(b, 0, length, white)
    else if (hongmei.has(deck.id)) {
      for (const side of [-1, 1]) dashed(b, (side * drive) / 3, length, white)
    } else if (half >= 5.9) {
      for (const side of [-1, 1]) {
        stripe(b, side * 0.109, length, paleYellow, 0.109)
        dashed(b, (side * drive) / 2, length, white)
      }
    } else dashed(b, 0, length, paleYellow)
  } else if (half > 3.4 && !['w131648506', 'w131648543'].includes(deck.id)) {
    dashed(b, 0, length, paleYellow)
  }
  if (b.detail) {
    for (const x of b.line.wet) {
      b.strip(x - 0.024, x + 0.024, -drive, drive, 0.006, 0x52534f, 'paint')
      b.strip(x + 0.031, x + 0.059, -drive, drive, 0.006, 0x9a9a90, 'paint')
    }
  }
}

/** The common campus type has an open band above and below a broad stone rail. */
function concreteRail(b: Bridge, a: number, c: number, side: number, axis: boolean): void {
  const h = b.line.half,
    z = (h - 0.15) * side
  const waterside = b.line.deck.id === 'w131648543' || b.line.deck.id === 'w131648506'
  const n = Math.max(2, Math.round((c - a) / (waterside ? 1.89 : axis ? 2.15 : 2.42)))
  const color = axis ? warmGranite : waterside ? 0x8e8982 : 0xa29f96
  const cap = axis ? 0xd1ccb9 : 0xb7b4ab
  const sill = axis ? 0.13 : 0.115
  b.sweep(a - 0.09, c + 0.09, z - 0.153, z + 0.153, -0.035, sill, color)
  b.sweep(a, c, z - 0.1, z + 0.1, 0.835, 0.982, cap)
  b.sweep(a, c, z - 0.069, z + 0.069, 0.295, 0.675, color)
  if (b.detail) {
    b.sweep(a, c, z - 0.088, z + 0.088, 0.659, 0.694, cap)
    b.sweep(a, c, z - 0.088, z + 0.088, 0.266, 0.309, color)
    b.sweep(a, c, z - 0.098, z + 0.098, 0.812, 0.839, 0x827f76)
  }
  for (let i = 0; i <= n; i++) {
    const x = a + (i * (c - a)) / n
    const terminal = i === 0 || i === n,
      w = terminal ? 0.155 : 0.107
    const y = b.level(x),
      top = y + (terminal ? 1.132 : 1.025)
    b.box(x - w, x + w, z - w, z + w, y - 0.005, top, color)
    if (!b.detail) continue
    b.box(x - w - 0.011, x + w + 0.011, z - w - 0.011, z + w + 0.011, top - 0.054, top + 0.026, cap)
    if (terminal) {
      b.box(x - w - 0.012, x + w + 0.012, z - w - 0.012, z + w + 0.012, y + 0.025, y + 0.18, 0x8c887f)
    } else if (axis) {
      const mid = x + ((c - a) / n) * 0.5
      const f = b.level(mid)
      b.box(mid - 0.045, mid + 0.045, z - 0.081, z + 0.081, f + 0.676, f + 0.854, color)
    }
  }
}

/** Short wooden island crossings. The cross-beams are only below foot level. */
function groveRail(b: Bridge, start: number, end: number, side: number): void {
  const W = b.line.half,
    z = (W - 0.151) * side
  const wood = 0x654b3d,
    darkWood = 0x514035
  b.sweep(start, end, z - 0.075, z + 0.075, 0.044, 0.165, darkWood, 'timber')
  for (const base of [0.238, 0.514, 0.79]) {
    b.sweep(start, end, z - 0.044, z + 0.044, base, base + 0.121, wood, 'timber')
  }
  if (b.detail) {
    b.sweep(start, end, z - 0.07, z + 0.07, 0.897, 0.966, 0x795c48, 'timber')
    b.sweep(start, end, z - 0.115, z + 0.116, -0.32, 0.031, darkWood, 'timber')
  }
  const n = Math.max(3, Math.round((end - start) / 2.07))
  for (let i = 0; i <= n; i++) {
    const x = start + (i * (end - start)) / n,
      y = b.level(x)
    const w = i === 0 || i === n ? 0.13 : 0.079
    b.box(x - w, x + w, z - w, z + w, y - 0.287, y + 1.131, darkWood, 'timber')
    b.box(
      x - w - 0.016,
      x + w + 0.016,
      z - w - 0.016,
      z + w + 0.016,
      y + 1.058,
      y + 1.154,
      0x755440,
      'timber',
    )
    if (!b.detail) continue
    b.box(x - w - 0.017, x + w + 0.017, z - w - 0.018, z + w + 0.018, y + 0.088, y + 0.134, iron, 'metal')
    if (side > 0) b.box(x - 0.085, x + 0.085, -W - 0.12, W + 0.12, y - 0.36, y - 0.194, wood, 'timber')
  }
}

function metalRail(b: Bridge, a: number, c: number, side: number, light: boolean): void {
  const z = side * (b.line.half - 0.105)
  const m = light ? 0xaaa99e : 0x878a84
  b.sweep(a, c, z - 0.11, z + 0.11, -0.04, 0.18, stone)
  b.sweep(a, c, z - 0.058, z + 0.058, 0.86, 0.995, m, 'metal')
  if (b.detail) {
    for (const v of [0.41, 0.635]) b.sweep(a, c, z - 0.024, z + 0.024, v, v + 0.055, m, 'metal')
  } else {
    b.sweep(a, c, z - 0.048, z + 0.048, 0.39, 0.62, m, 'metal')
  }
  const n = Math.max(2, Math.round((c - a) / (b.detail ? 1.72 : 3.55)))
  for (let i = 0; i <= n; i++) {
    const x = a + ((c - a) * i) / n,
      h = b.level(x)
    b.box(x - 0.062, x + 0.062, z - 0.064, z + 0.064, h + 0.14, h + 0.912, m, 'metal')
    if (b.detail) b.box(x - 0.1, x + 0.1, z - 0.1, z + 0.1, h + 0.15, h + 0.236, iron, 'metal')
  }
}

function slat(b: Bridge, x: number, side: number): void {
  const z = side * (b.line.half - 0.235),
    y = b.level(x)
  const w = 0.022
  const rim = (h: number, o: number): XYZ[] => {
    const v = z + o * side
    return [
      [x - w, y + h, v - 0.038],
      [x - w, y + h, v + 0.038],
      [x + w, y + h, v + 0.038],
      [x + w, y + h, v - 0.038],
    ]
  }
  const a = rim(0.075, 0),
    c = rim(0.43, 0),
    e = rim(1.155, 0.172)
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4
    b.face('metal', paintedSteel, [a[k], a[j], c[j], c[k]])
    b.face('metal', paintedSteel, [c[k], c[j], e[j], e[k]])
  }
  b.face('metal', 0x66605a, e)
}

/** Dark sloped blades and paired timber handrails from the cherry promenade. */
function* promenade(b: Bridge, a: number, c: number, side: number): Generator<void> {
  const z = side * (b.line.half - 0.23)
  if (b.line.deck.id === WAVE_ID) {
    // Pale side panels rise and fall independently of the accessible path's gradient.
    const crest = (s: number) => {
      const f = (s - a) / (c - a)
      return b.level(s) + 0.093 + 0.081 * Math.sin(3 * Math.PI * f) ** 2
    }
    const xs = b.line.cuts(a, c, b.detail ? 0.47 : 1.46)
    const center = side * (b.line.half - 0.135)
    for (let i = 1; i < xs.length; i++) {
      const u = xs[i - 1],
        v = xs[i]
      const lo = center - 0.171,
        hi = center + 0.171
      const caps = (i === 1 ? 1 : 0) + (i === xs.length - 1 ? 2 : 0)
      b.prism(
        u,
        v,
        lo,
        hi,
        b.level(u) - 0.2,
        b.level(v) - 0.2,
        crest(u),
        crest(v),
        0xd7d7d0,
        'concrete',
        caps,
      )
      if (b.detail) {
        b.prism(
          u,
          v,
          lo - 0.021,
          hi + 0.021,
          crest(u) - 0.024,
          crest(v) - 0.024,
          crest(u) + 0.013,
          crest(v) + 0.013,
          0xe9e9df,
          'concrete',
          caps,
        )
      }
    }
  } else b.sweep(a, c, z - 0.155, z + 0.155, -0.03, 0.098, 0xa1998e)
  for (const [h, offset] of [
    [0.427, -0.064],
    [0.929, 0.054],
  ]) {
    const q = z + offset * side
    b.sweep(a, c, q - 0.048, q + 0.048, h, h + 0.066, 0xb4906d, 'timber')
  }
  const count = Math.ceil((c - a) / (b.detail ? 0.16 : 0.72))
  for (let i = 0; i <= count; ++i) {
    const x = a + ((c - a) * i) / count
    if (b.detail) slat(b, x, side)
    else {
      const y = b.level(x)
      b.box(x - 0.068, x + 0.068, z - 0.08, z + 0.08, y + 0.06, y + 1.1, paintedSteel, 'metal')
    }
    if (i % 24 === 23) yield
  }
}

function light(b: Bridge, s: number, z: number, tall: boolean): void {
  const base = b.level(s)
  const peak = base + (tall ? 4.5 : 3.34)
  if (!b.detail) {
    b.box(s - 0.06, s + 0.06, z - 0.06, z + 0.06, base, peak, iron, 'metal')
    b.box(s - 0.16, s + 0.16, z - 0.16, z + 0.16, peak, peak + 0.18, 0xffecc5, 'lamp')
    return
  }
  b.post(s, z, base - 0.026, base + 0.15, 0.138, 0.138, dark, 'metal')
  b.post(s, z, base + 0.14, base + 0.52, 0.099, 0.082, iron)
  b.post(s, z, base + 0.5, peak, 0.068, 0.046, 0x757773)
  b.post(s, z, peak - 0.03, peak + 0.046, 0.073, 0.144, iron)
  b.post(s, z, peak + 0.04, peak + 0.179, 0.13, 0.185, 0xfff3d7, 'lamp', 12)
  b.post(s, z, peak + 0.177, peak + 0.229, 0.263, 0.217, iron, 'metal', 12)
  b.post(s, z, peak + 0.228, peak + 0.284, 0.218, 0.049, 0x727574, 'metal', 12)
}

/** West gate posts follow the renovated gateway's red, upward-flaring petal luminaires. */
function gateLight(b: Bridge, s: number, z: number): void {
  const base = b.level(s)
  const top = base + 5.46
  const red = 0x974737
  if (b.detail) {
    b.box(s - 0.22, s + 0.22, z - 0.22, z + 0.22, base - 0.012, base + 0.21, 0xb5aca0)
    b.post(s, z, base + 0.18, base + 0.76, 0.16, 0.118, 0x682e27)
    b.post(s, z, base + 0.75, top, 0.107, 0.075, red)
    b.post(s, z, top - 0.39, top - 0.325, 0.14, 0.14, 0xd1a867)
    b.post(s, z, top - 0.174, top + 0.07, 0.121, 0.285, red)
    b.post(s, z, top, top + 0.29, 0.148, 0.179, 0xffe6b7, 'lamp')
    for (let i = 0; i < 6; ++i) {
      const angle = (Math.PI * i) / 3
      const ring = (r: number, t: number, y: number): XYZ => [
        s + r * Math.cos(angle) - t * Math.sin(angle),
        top + y,
        z + r * Math.sin(angle) + t * Math.cos(angle),
      ]
      b.face('lamp', 0xffebc4, [
        ring(0.265, -0.068, 0.047),
        ring(0.601, -0.055, 0.168),
        ring(0.601, 0.055, 0.168),
        ring(0.265, 0.068, 0.047),
      ])
      for (const [v, dy, hex, mat] of [
        [0, 0.072, red, 'metal'],
        [0.072, 0.033, 0xffe3bc, 'lamp'],
      ] as const) {
        const q = [
          ring(0.11, -0.12, v),
          ring(0.11, 0.12, v),
          ring(0.632, 0.087, v + 0.19),
          ring(0.632, -0.087, v + 0.19),
        ]
        const u = q.map(([x, y, z]): XYZ => [x, y + dy, z])
        b.face(mat, hex, u)
        b.face(mat, hex, [...q].reverse())
        for (let k = 0; k < 4; ++k) b.face(mat, hex, [q[k], q[(k + 1) % 4], u[(k + 1) % 4], u[k]])
      }
    }
  } else {
    b.box(s - 0.09, s + 0.09, z - 0.09, z + 0.09, base, top, red, 'metal')
    b.box(s - 0.37, s + 0.37, z - 0.37, z + 0.37, top, top + 0.14, 0xffe3bc, 'lamp')
  }
}

function* guanghua(b: Bridge): Generator<void> {
  const { length: L, half: W } = b.line
  const { start, end } = railPlan(b.line)
  const lane = 12,
    laneHalf = 2.5,
    core = lane - laneHalf
  b.strip(0, L, -core, core, 0, 0xd7d4ca, 'paving')
  b.strip(0, L, -2.35, 2.35, 0.016, 0xd6c4a3, 'paving')
  for (const side of [-1, 1]) {
    const m = side * lane
    const l = m - laneHalf,
      r = m + laneHalf
    b.strip(0, L, l, r, 0, 0x55575d, 'asphalt')
    approach(b, 'asphalt', 0x55575d, l, r)
    stripe(b, l + 0.47, L, 0xecece3, 0.126)
    stripe(b, r - 0.47, L, 0xecece3, 0.126)
    b.strip(0, L, side < 0 ? -W : r, side < 0 ? l : W, 0, 0xcdcdbe, 'paving')
    for (const p of [core - 0.21, lane + laneHalf + 0.21]) {
      const z = p * side
      b.sweep(0.03, L - 0.03, z - 0.21, z + 0.21, -0.012, 0.049, 0xb2b2a8)
    }
    const marker = side * 7.72
    b.strip(0, L, marker - 0.072, marker + 0.072, 0.015, 0xb9b7ae, 'paving')
    metalRail(b, start, end, side, true)
    const n = Math.floor(L / 1.94)
    const z = side * (core - 0.74)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * L) / n,
        u = b.level(x)
      if (b.detail) {
        b.post(x, z, u, u + 0.76, 0.079, 0.071, 0x525253)
        b.post(x, z, u + 0.595, u + 0.644, 0.079, 0.079, 0xdedccc)
        b.post(x, z, u + 0.756, u + 0.796, 0.078, 0.048, 0x737674)
      } else {
        b.box(x - 0.078, x + 0.078, z - 0.078, z + 0.078, u, u + 0.76, 0x5a5b5d, 'metal')
      }
      if (i % 6 === 5) yield
    }
    for (const u of [0.3, 0.78]) gateLight(b, u * L, side * (W - 0.49))
    yield
  }
}

export function* modernBridge(b: Bridge): Generator<void> {
  const { half: W } = b.line
  const { city, plaza, walk, foot, axis, grove, start: a, end: c, first, last } = railPlan(b.line)
  structure(b, city, walk || foot || grove, plaza)
  yield
  if (plaza) {
    yield* guanghua(b)
    return
  }
  surface(b, city, walk, foot, axis, grove)
  yield
  for (const side of [-1, 1]) {
    if (city || walk) metalRail(b, a, c, side, walk)
    else if (foot) yield* promenade(b, a, c, side)
    else if (grove) groveRail(b, a, c, side)
    else concreteRail(b, a, c, side, axis)
    yield
    if (city || walk) continue
    const outside = (W - 0.201) * side
    if (axis) {
      for (const x of [first, last]) light(b, x, outside, true)
    } else if (!grove && !foot) {
      light(b, side < 0 ? first : last, outside, false)
    } else if (b.detail) {
      // Short marker lights are flush with the curb, leaving the path unobstructed.
      for (const s of [a, c]) {
        const y = b.level(s)
        const z = side * (W - 0.35)
        b.box(s - 0.096, s + 0.096, z - 0.036, z + 0.036, y + 0.036, y + 0.104, 0x696860, 'metal')
        b.box(s - 0.068, s + 0.068, z - 0.039, z + 0.039, y + 0.045, y + 0.085, 0xffe4b6, 'lamp')
      }
    }
  }
}
