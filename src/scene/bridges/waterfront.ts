/**
 * Local construction around the Student Centre bend of the Yingtao River.
 * Units and the common shoreline basis are in waterfront-plan.ts.
 */
import { POND, type XYZ, type XZ } from './alignment'
import { Bridge, type Surface } from './fabric'
import {
  CAFE_LEVEL as D,
  SMALL_LEVEL as S,
  PLAZA_LEVEL as P,
  TREE,
  bedSpans,
  steles,
  terraceTables,
  seatRuns,
  stairWalk,
  rectangle,
  sampled,
  polar,
  towards,
  raised,
  tableV,
  cafeOuter,
  smallArc,
  smallInner,
  plazaArc,
} from './waterfront-plan'

const IVORY = 0xd4d2c6,
  SLATE = 0x63655f
const DECK = 0xa6896f,
  GRILLE = 0x494d4d,
  STEEL = 0x787b76
const DEEP = 0x343b37,
  SOIL = 0x655640
const chair = 0x474e48
const point = (q: XZ, y: number): XYZ => [q[0], y, q[1]]
type Height = number | ((s: number, z: number) => number)
type Curve = (f: number) => XZ
const level = (y: Height, p: XZ) => (typeof y === 'number' ? y : y(...p))

function positive(q: XZ[]): XZ[] {
  const [a, d, c] = q
  const sign = (d[0] - a[0]) * (c[1] - a[1]) - (d[1] - a[1]) * (c[0] - a[0])
  return sign > 0 ? q.slice().reverse() : q
}

function finish(b: Bridge, shape: XZ[], y: Height, shade: number, mat: Surface) {
  b.face(
    mat,
    shade,
    positive(shape).map(p => point(p, level(y, p))),
  )
}

/** Convex strip cell, with absolute top and bottom surfaces. A continuous beam
 * can skip its two internal end faces if its long edges are sides 0 and 2. */
function volume(
  b: Bridge,
  q: XZ[],
  low: Height,
  high: Height,
  rgb: number,
  mat: Surface = 'concrete',
  hideEnds = false,
): void {
  const a = positive(q)
  const top = a.map(p => point(p, level(high, p)))
  const base = a.map(p => point(p, level(low, p)))
  b.face(mat, rgb, top)
  b.face(mat, rgb, base.slice().reverse(), undefined, 0.6)
  for (let j = 0; j < a.length; j++) {
    if (hideEnds && j % 2) continue
    const i = (j + 1) % a.length
    b.face(mat, rgb, [base[j], base[i], top[i], top[j]], undefined, 0.92)
  }
}
function beam(
  b: Bridge,
  p: XZ,
  q: XZ,
  w: number,
  y0: number,
  y1: number,
  rgb: number,
  mat: Surface = 'metal',
  hideEnds = false,
) {
  const u = q[0] - p[0],
    v = q[1] - p[1]
  const f = w / Math.hypot(u, v) / 2
  const off = ([x, z]: XZ, s: number): XZ => [x - s * v * f, z + s * u * f]
  volume(b, [off(p, 1), off(q, 1), off(q, -1), off(p, -1)], y0, y1, rgb, mat, hideEnds)
}

function railing(b: Bridge, chain: XZ[], y: number): void {
  const timber = y === S
  const top = timber ? 0x785446 : 0x907363
  for (let i = 1; i < chain.length; i++) {
    const base = chain[i - 1],
      end = chain[i]
    const interior = i > 1 && i < chain.length - 1
    beam(b, base, end, timber ? 0.165 : 0.132, y + 0.913, y + 1.021, top, 'timber', interior)
    beam(b, base, end, 0.08, y + 0.282, y + 0.352, 0x968478, 'metal', interior)
    if (b.detail) {
      beam(b, base, end, 0.044, y + 0.847, y + 0.882, timber ? 0x866858 : 0x93887b, 'metal', interior)
      beam(b, base, end, 0.16, y - 0.006, y + 0.042, 0xc2beb2, 'concrete', interior)
    }
  }
  for (let i = 0; i < chain.length; ++i) {
    const [s, t] = chain[i]
    const r = i === 0 || i === chain.length - 1 ? 0.046 : 0.029
    b.box(s - r, s + r, t - r, t + r, y - 0.029, y + 0.95, timber ? 0x7a6c61 : 0x8c7d71, 'metal')
    if (b.detail) b.box(s - 0.063, s + 0.063, t - 0.064, t + 0.064, y, y + 0.071, STEEL, 'metal')
  }
}

function platform(b: Bridge, outer: Curve, inner: Curve, n: number, y: number): void {
  const rim = (t: number) => towards(outer(t), inner(t), 0.054)
  for (let i = 0; i < n; ++i) {
    const f = i / n,
      g = (i + 1) / n
    const a = outer(f),
      d = outer(g),
      c = inner(g),
      e = inner(f)
    volume(b, [a, d, c, e], y - 0.245, y - 0.014, IVORY, 'concrete', i !== 0 && i !== n - 1)
    finish(b, [rim(f), rim(g), c, e], y, y === S ? 0x95715d : DECK, 'timber')
    if (b.detail) {
      const mid = (f + g) / 2
      const post = towards(outer(mid), inner(mid), 0.14)
      if (i % 4 === 1) {
        b.post(post[0], post[1], POND - 0.53, y - 0.242, 0.19, 0.173, 0x828477, 'concrete')
      }
      const z0 = towards(a, e, 0.113),
        z1 = towards(d, c, 0.113)
      beam(b, z0, z1, 0.17, y - 0.353, y - 0.222, SLATE, 'metal', true)
    }
  }
  railing(b, sampled(n, outer), y)
  for (const t of [0, 1]) {
    const p = outer(t),
      q = inner(t)
    railing(
      b,
      sampled(b.detail ? 3 : 1, f => towards(p, q, f)),
      y,
    )
  }
}

function shrub(b: Bridge, x: number, v: number, top: number, k: number): void {
  const green = [0x516939, 0x557143, 0x63824e, 0x665041, 0x456939, 0x46633d, 0x5d7845]
  const tint = green[(k * 11 + 1) % green.length]
  const phase = Math.sin(k * 3.68),
    h = 0.22 + 0.065 * phase
  const r = 0.42 + 0.073 * Math.cos(4.5 * k)
  if (!b.detail) {
    b.box(x - r, x + r, v - r, v + r, top - 0.03, top + h, tint, 'foliage')
    return
  }
  for (let j = 0; j < 9; ++j) {
    const blade = (n: number, level: number): XYZ => {
      const a = (n * 2 * Math.PI) / 9 + phase
      const radius = r * (1 + 0.19 * Math.sin((n * Math.PI * 6) / 9 + k)) * (level ? 0.69 : 1)
      return [
        x + radius * Math.cos(a),
        top + (level ? h * (1 + Math.cos(a * 4) * 0.19) : -0.018),
        v + radius * Math.sin(a),
      ]
    }
    b.face('foliage', tint, [blade(j, 0), blade(j, 1), blade(j + 1, 1), blade(j + 1, 0)], undefined, 0.7)
    b.face('foliage', 0x486139, [[x, top + h * 1.31, v], blade(j + 1, 1), blade(j, 1)])
  }
  // Small sprays break the hard silhouette of the substrate and overlap the soil edge.
  for (let j = 0; j < 34; j++) {
    const a = j * 2.39996 + phase,
      f = Math.sqrt(j / 34)
    const s = x + r * f * Math.cos(a),
      z = v + r * f * Math.sin(a)
    const y = top + h * (1.31 - f * f * 0.76) + 0.027 * Math.cos(3 * j + k)
    for (let i = 0; i < 3; i++) {
      const t = a + i * 2.094,
        p = Math.cos(t),
        q = Math.sin(t)
      const len = 0.108 + 0.037 * Math.sin(k + i + j)
      const rgb = green[(i + j * 2 + k) % green.length]
      const lift = 0.074 + Math.abs(q) * 0.064
      b.face('foliage', rgb, [
        [s, y, z],
        [s + p * len * 0.56 - q * 0.042, y + lift * 0.7, z + q * len * 0.56 + p * 0.042],
        [s + p * len, y + lift, z + q * len],
        [s + p * len * 0.56 + q * 0.042, y + lift * 0.7, z + q * len * 0.56 - p * 0.042],
      ])
    }
    if (k % 6 === 1 || (k % 9 === 7 && j % 2 === 1)) {
      const a0 = y + 0.145
      b.face('foliage', j % 3 ? 0xad5254 : 0x9f4250, [
        [s - 0.039, a0, z],
        [s, a0 + 0.025, z + 0.044],
        [s + 0.039, a0, z],
        [s, a0 + 0.025, z - 0.044],
      ])
    }
  }
}

/** Two grades connected by short stair flights between the flower beds. */
function* terrace(b: Bridge): Generator<void> {
  platform(b, cafeOuter, f => [20 + 52 * f, -2.86], b.detail ? 36 : 14, D)
  yield
  const cuts = [18, 20, 22, 70, 72, 74]
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      c = cuts[i]
    const u = raised(a),
      v = raised(c)
    b.prism(a, c, -1.66, 5.4, -0.025, -0.025, u, v, 0xd6d1c0, 'paving')
    // Brick colour continues the public trail across the two shallow end ramps.
    for (const sign of [-1, 1]) {
      const center = 1.65 + sign * 1.248
      finish(b, rectangle(a, c, center - 0.04, center + 0.04), x => raised(x) + 0.009, 0xe0dbce, 'concrete')
    }
    finish(b, rectangle(a, c, 0.44, 2.86), x => raised(x) + 0.008, 0xb77962, 'paving')
    volume(
      b,
      rectangle(a, c, 5.4, 6),
      -0.02,
      (s, t) => D + ((raised(s) - D) * (6 - t)) / 0.6,
      0xbdb9ad,
      'paving',
    )
    if (a < 20 || c > 72) continue
    for (let j = 0; j < 4; ++j) {
      const h0 = D + ((u - D) * (j + 1)) / 4
      const h1 = D + ((v - D) * (j + 1)) / 4
      b.prism(a, c, -2.86 + 0.3 * j, -2.56 + 0.3 * j, -0.016, -0.016, h0, h1, IVORY)
    }
  }
  for (const [x, y] of bedSpans) {
    const top = 0.632
    b.box(x, y, -2.87, -1.49, -0.018, top, 0xbdb8ac)
    b.box(x - 0.023, y + 0.023, -2.892, -1.46, top - 0.043, top + 0.023, IVORY)
    finish(b, rectangle(x + 0.09, y - 0.09, -2.757, -1.58), top + 0.032, SOIL, 'concrete')
    const n = Math.floor((y - x) / (b.detail ? 0.62 : 0.9))
    for (let i = 0; i < n; i++) {
      const k = i + Math.round(x)
      shrub(b, x + ((i + 0.5) * (y - x)) / n, -2.19 + Math.sin(k * 3.71) * 0.114, top + 0.031, k)
      if (i % 4 === 3) yield
    }
  }
}

function* canopy(b: Bridge): Generator<void> {
  // Concrete fins extending beyond three stepped lattice panels. Keep V=0.375..2.925 clear.
  for (const [i, s] of steles.entries()) {
    const high = [4.9, 4.57, 4.16, 4.19][i]
    b.box(s - 0.78, s + 0.78, 3.65, 4.31, 0.327, high, 0xb5b3ac)
    if (b.detail) {
      for (let y = 1; y < high - 0.05; y += 0.86) {
        b.box(s - 0.78, s + 0.78, 3.64, 4.32, y - 0.007, y + 0.007, 0x909089)
      }
      b.box(s - 0.81, s + 0.81, 3.62, 4.34, high - 0.072, high + 0.023, IVORY)
    }
  }
  for (const [i, q] of [
    [23.8, 40.7, 4.17],
    [40.93, 53.5, 3.85],
    [53.78, 66.7, 3.62],
  ].entries()) {
    const [u0, u1, y] = q
    const v0 = -0.76 + i * 0.17,
      v1 = 5.765
    const columns = Math.round((u1 - u0) / (b.detail ? 0.825 : 1.72))
    const rows = b.detail ? 8 : 3
    for (let k = 0; k <= columns; ++k) {
      const s = u0 + ((u1 - u0) * k) / columns
      b.box(s - 0.053, s + 0.053, v0, v1, y - 0.131, y + 0.023, GRILLE, 'metal')
    }
    for (let k = 0; k <= rows; ++k) {
      const t = v0 + (k * (v1 - v0)) / rows
      b.box(u0 - 0.068, u1 + 0.068, t - 0.057, t + 0.057, y - 0.17, y + 0.018, 0x515756, 'metal')
    }
    if (b.detail) {
      b.box(i === 0 ? u0 : steles[i], u1, 3.55, 4.07, y - 0.27, y - 0.167, 0x555b59, 'metal')
      for (let j = 0; j < 3; j++) {
        const x = u0 + ((j + 0.5) * (u1 - u0)) / 3
        b.box(x - 0.348, x + 0.348, 1.598, 1.778, y - 0.205, y - 0.159, 0xeae3cd, 'lamp')
      }
    }
    yield
  }
  // The service hatch is based on the later university photo. No invented shop sign.
  b.box(24.64, 33.38, 3.51, 5.82, 0.335, 1.293, 0xc8c5b7)
  b.box(24.64, 33.38, 3.51, 5.82, 2.81, 3.42, 0xc8c5b7)
  b.box(24.64, 33.38, 5.496, 5.82, 1.28, 2.826, 0x726c5f)
  b.box(24.64, 25.2, 3.51, 5.82, 1.28, 2.815, 0xc8c5b7)
  b.box(32.82, 33.38, 3.51, 5.82, 1.28, 2.815, 0xc8c5b7)
  b.box(24.35, 33.6, 3.225, 5.96, 3.37, 3.531, SLATE, 'metal')
  b.box(25.2, 26.717, 3.46, 3.53, 1.32, 2.826, 0x657f84)
  b.box(29.765, 32.82, 3.46, 3.53, 1.32, 2.826, 0x66808a)
  b.box(25.064, 32.96, 3.277, 5.512, 1.269, 1.382, 0x83705d, 'timber')
  b.box(25.15, 32.86, 3.396, 3.55, 2.738, 2.843, DEEP, 'metal')
  for (let i = 0; i <= 5; ++i) {
    const x = 25.19 + i * 1.525
    b.box(x - 0.029, x + 0.029, 3.398, 3.498, 1.366, 2.836, DEEP, 'metal')
  }
  if (b.detail) {
    b.box(26.75, 29.716, 4.083, 4.225, 2.768, 2.801, 0xfff4e0, 'lamp')
    b.box(26.82, 30.09, 5.14, 5.51, 1.962, 2.022, 0x8f7b69, 'timber')
    for (let j = 0; j < 8; j++) {
      const x = 26.942 + j * 0.343
      b.post(x, 5.302, 2.02, 2.286, 0.097, 0.097, j % 2 ? 0xa78c70 : 0x9b6e53, 'concrete', 8)
      b.post(x, 5.302, 2.284, 2.31, 0.111, 0.111, 0xa69f94, 'metal', 8)
    }
    b.box(28.71, 29.456, 4.058, 4.553, 1.372, 1.498, 0x474e50, 'metal')
    b.box(28.759, 29.421, 4.225, 4.539, 1.467, 1.891, 0x849398, 'metal')
    b.box(28.708, 29.461, 4.011, 4.566, 1.778, 1.933, 0xa7b1b3, 'metal')
    for (const s of [28.86, 29.21]) {
      b.post(s, 4.113, 1.492, 1.595, 0.049, 0.061, 0xece2d1, 'concrete')
      b.post(s, 4.113, 1.692, 1.786, 0.024, 0.064, 0x414442, 'metal')
    }
  }
}

function cafeTable(b: Bridge, u: number, index: number) {
  const v = tableV(u)
  const height = D + 2.29 + (index % 3) * 0.04
  const radii = [1.56, 1.534, 1.51]
  const radius = radii[index % 3]
  const n = b.detail ? 8 : 6
  const tone = [0x3d6054, 0x578070, 0x486a5e, 0x47665f][index % 4]
  const corner = (k: number, f: number, y: number) =>
    point(polar([u, v], radius * f, (2 * Math.PI * k) / n + index * 0.391), y)
  for (let k = 0; k < n; k++) {
    const p = corner(k, 1, height),
      q = corner(k + 1, 1, height)
    const a = corner(k, 0.198, height + 0.33),
      c = corner(k + 1, 0.198, height + 0.33)
    b.face('concrete', tone, [p, a, c, q])
    b.face('concrete', tone, [q, c, a, p], undefined, 0.72)
    b.face('concrete', tone, [
      [u, height + 0.44, v],
      corner(k + 1, 0.227, height + 0.368),
      corner(k, 0.227, height + 0.368),
    ])
    if (b.detail) {
      b.face('concrete', tone, [p, q, corner(k + 1, 1, height - 0.068), corner(k, 1, height - 0.068)])
      b.face('concrete', 0x2d4c42, [
        a,
        corner(k, 0.2, height + 0.377),
        corner(k + 1, 0.2, height + 0.377),
        c,
      ])
      b.face('metal', 0xb2afa1, [p, corner(k + 0.019, 1, height), [u, height + 0.307, v]])
    }
  }
  if (!b.detail) {
    b.box(u - 0.047, u + 0.047, v - 0.047, v + 0.047, D, height + 0.38, SLATE, 'metal')
    return
  }
  b.post(u, v, D, height + 0.437, 0.035, 0.022, 0x6a6453, 'metal', 6)
  b.post(u, v, D, D + 0.081, 0.26, 0.223, chair)
  b.post(u, v, D + 0.696, D + 0.75, 0.483, 0.493, 0x8b7a62, 'timber', 14)
  for (const side of [-1, 1]) {
    const x = u + side * 0.807
    b.box(x - 0.22, x + 0.22, v - 0.205, v + 0.205, D + 0.421, D + 0.466, chair, 'metal')
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const p = x + s * 0.174,
          z = v + k * 0.178
        b.box(
          p - 0.014,
          p + 0.014,
          z - 0.014,
          z + 0.014,
          D,
          D + (s === side ? 0.812 : 0.423),
          chair,
          'metal',
        )
      }
    const back = x + side * 0.182
    b.box(back - 0.036, back + 0.036, v - 0.206, v + 0.206, D + 0.665, D + 0.847, 0x5a5448, 'timber')
  }
}

function landing(b: Bridge): void {
  platform(b, smallArc, smallInner, b.detail ? 24 : 10, S)
  for (const step of stairWalk) volume(b, step.outline, -0.03, step.y, 0xe2dfd3)
}

function plaza(b: Bridge): void {
  const n = b.detail ? 38 : 14
  const center: XZ = [154.4, -32.29]
  b.box(145.13, 163.67, -34.49, -32.29, -0.03, P, 0xb77d60, 'paving')
  for (let i = 0; i < n; ++i) {
    const a = plazaArc(i / n),
      d = plazaArc((i + 1) / n)
    finish(b, [center, a, d], P, 0xbb8366, 'paving')
    beam(b, a, d, 0.29, -0.075, P + 0.028, IVORY, 'concrete', true)
  }
  for (const [s, t] of seatRuns) {
    for (let k = 0; k < n / 2; ++k) {
      const f = s + (2 * (t - s) * k) / n,
        g = s + (2 * (t - s) * (k + 1)) / n
      beam(
        b,
        plazaArc(f, 0.38),
        plazaArc(g, 0.38),
        0.73,
        P - 0.01,
        P + 0.386,
        0xbebeb5,
        'concrete',
        k > 0 && k + 1 < n / 2,
      )
      beam(
        b,
        plazaArc(f, 0.38),
        plazaArc(g, 0.38),
        0.764,
        P + 0.382,
        P + 0.456,
        0xe0ddd3,
        'concrete',
        k > 0 && k + 1 < n / 2,
      )
    }
  }
  const c = b.detail ? 36 : 14
  for (let k = 0; k < c; k++) {
    const a = (k * Math.PI * 2) / c,
      d = ((k + 1) * Math.PI * 2) / c
    const ring = (lo: number, hi: number) => [
      polar(TREE, lo, a),
      polar(TREE, hi, a),
      polar(TREE, hi, d),
      polar(TREE, lo, d),
    ]
    volume(b, ring(1.235, 1.631), P, P + 0.401, 0xbabbb4, 'concrete')
    if (b.detail) volume(b, ring(1.21, 1.676), P + 0.4, P + 0.471, 0xd8d7d1)
    finish(b, [TREE, polar(TREE, 1.26, a), polar(TREE, 1.26, d)], 0.336, SOIL, 'concrete')
  }
  // A single cherry tree at TREE is supplied by the season-aware vegetation layer.
}

export function* waterfront(b: Bridge): Generator<void> {
  yield* terrace(b)
  yield
  yield* canopy(b)
  for (const [i, u] of terraceTables.entries()) {
    cafeTable(b, u, i)
    if (i % 2) yield
  }
  landing(b)
  yield
  plaza(b)
  yield
}
