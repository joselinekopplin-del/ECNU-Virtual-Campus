import { Batch, T, PI, TAU, off, at, circle, rect, edges, random, tint, angle, dist } from './geometry.mjs'
const polar = (p, r, t) => off(p, t, r, 0)
function arc(p, r0, r1, a, b, n = 24) {
  const edge = (r, u, v) => Array.from({ length: n + 1 }, (_, i) => polar(p, r, u + ((v - u) * i) / n))
  return [...edge(r1, a, b), ...edge(r0, b, a)]
}
function lowWall(m, p, w, d, y, h, colour, a) {
  m.box(p, w, d, y, h, colour, a, T.stone)
  m.box(p, w + 0.1, d + 0.085, h, h + 0.063, 'e6ddd4', a, T.stone)
}
function shrub(m, p, y, r, h, color, n = 10) {
  let top = circle(p, r * 0.21, n),
    mid = circle(p, r, n),
    neck = circle(p, r * 0.82, n),
    foot = circle(p, r * 0.75, n)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    m.quad(
      at(foot[j], y),
      at(foot[i], y),
      at(mid[i], y + h * 0.48),
      at(mid[j], y + h * 0.48),
      tint(color, 0.73 + 0.06 * (i % 3)),
      T.bark,
    )
    m.quad(
      at(mid[j], y + h * 0.48),
      at(mid[i], y + h * 0.48),
      at(neck[i], y + h * 0.82),
      at(neck[j], y + h * 0.82),
      color,
      T.bark,
    )
    m.quad(
      at(neck[j], y + h * 0.82),
      at(neck[i], y + h * 0.82),
      at(top[i], y + h),
      at(top[j], y + h),
      tint(color, 1.12),
      T.bark,
    )
  }
  m.plane([top], y + h, tint(color, 1.19), T.bark)
}
function summer(m, c) {
  const rng = random(213)
  m.solid([circle(c, 7.4, 64)], 0.025, 0.193, 'bdaca1', 'b7ab9b', T.stone)
  m.solid([circle(c, 6.85, 64)], 0.193, 0.244, 'cbc5b6', '786849', T.stone, T.bark)
  for (let i = 0; i < 3; i++) {
    let a = (i * TAU) / 3 + 0.19,
      b = a + TAU / 3 - 0.36
    m.solid([arc(c, 3.9, 6.69, a, b, 26)], 0.22, 0.91, '753234', '973438', T.bark, T.bark)
    for (let j = 0; j < 70; j++) {
      let k = polar(c, 4.13 + rng() * 2.28, a + 0.04 + rng() * (b - a - 0.07))
      shrub(m, k, 0.87, 0.23 + 0.32 * rng(), 0.12 + rng() * 0.24, tint('9f373c', 0.8 + 0.3 * rng()), 5)
    }
  }
  m.solid([circle(c, 3.55, 32)], 0.24, 0.39, '5c792f', '8d9b43', T.bark)
  for (let j = 0; j < 7; j++)
    shrub(m, polar(c, 2.2, (j * TAU) / 7), 0.33, 1.06, 1.85 - rng() * 0.56, j % 2 ? '9fa331' : '819232')
  shrub(m, c, 0.44, 1.15, 1.94, '889437')
  for (let d of [0.4, 2.25, 4.6, 5.03]) {
    const p = polar(c, 9.2, d),
      a = d + PI / 2
    lowWall(m, p, 2.2, 0.53, 0.02, 0.47, '9a9687', a)
  }
}
function memorial(m, p, a) {
  const white = 'f3f3ed'
  for (const side of [-1, 1]) {
    const q = off(p, a, side * 3.06, 0)
    m.box(q, 1.07, 1.19, 0, 7.38, white, a, T.wall)
    m.box(q, 1.16, 1.25, 0, 0.25, 'd1d1ca', a, T.stone)
    for (let k = 1; k <= 9; k++) m.box(q, 1.076, 1.198, k * 0.75, k * 0.75 + 0.023, 'b8babe', a, T.stone)
  }
  m.box(p, 5.09, 1.19, 6.46, 7.38, white, a, T.wall)
  for (let j = -2; j <= 2; j++)
    m.box(off(p, a, j * 1.035, 0), 0.022, 1.204, 6.47, 7.38, 'b4b9bd', a, T.wall)
  flatPath(m, off(p, a, 0, 0.01), 5.1, 8.1, a, 0.098, 'c9c4b7')
  for (let j = 0; j < 3; j++)
    lowWall(m, off(p, a, -4.9 - j * 0.25, -3.46 + j * 2.7), 2.35, 0.74, 0.05, 0.48, 'bbb8ac', a + PI / 2)
}
function flatPath(m, p, w, d, a, y, c) {
  m.plane([rect(p, w, d, a)], y, c, T.stone)
}
export function gardens(m, world, land, s) {
  const rng = random(341)
  summer(m, s.summer)
  memorial(m, s.master, s.masterAngle)
  // Light banners along the riverside walk. Positions use the actual street-light poles.
  for (const [x, z, a] of land.lamps) {
    if (x < -403 || x > 27 || z > -142 || z < -335 || z > -0.0015 * (x - 16) ** 2 + 0.79 * x - 150) continue
    const q = [x, z]
    for (let i of [-1, 1]) {
      const v = off(q, a, i * 0.41, 0)
      m.box(v, 0.65, 0.052, 2.92, 4.81, 'a82b38', a, T.wall)
      for (let h of [2.89, 4.81]) m.box(v, 0.9, 0.085, h, h + 0.046, '7f8582', a, T.metal)
      for (let face of [-1, 1])
        for (let k = 0; k < 3; k++)
          m.box(
            off(v, a, 0, 0.043 * face),
            0.29 - k * 0.063,
            0.019,
            3.74 + k * 0.17,
            3.81 + k * 0.17,
            'e2c28a',
            a,
            T.metal,
          )
    }
  }
  // Library approach, red benches, step lights and formal paving.
  const lib = [-178.76, 226.26],
    a = -0.317
  for (let xx of [18, 29, 54, 64, 78])
    for (let zz of [15, 24]) {
      if (xx === 18 && zz === 15) continue
      const p = off(lib, a, xx, zz)
      m.pillar(p, 0.086, 0.085, 4.7, 'c3c7ca', 8, T.metal)
      m.box(p, 0.29, 0.29, 4.58, 4.99, 'fff2cd', a, T.lamp)
      m.box(p, 0.38, 0.38, 4.99, 5.05, '8b9998', a, T.metal)
    }
  for (let [x, z] of [
    [-194, 281],
    [-171, 285],
    [-92, 258],
    [-97, 272],
  ]) {
    const p = [x, z]
    m.solid([circle(p, 2.38, 20)], 0, 0.54, 'b1a799', 'cdc2b3', T.stone)
    shrub(m, p, 0.54, 2.12, 0.49, '86504b', 14)
  }
  // Ornamental planted strips on the outer approach to the Dongchuan Road gate.
  for (let z of [4.2, 8.8]) {
    for (let side of [-1, 1]) {
      let p = off([19, 659], a, side * 10.2, z)
      m.box(p, 12.25, 1.61, 0.04, 0.247, '958e81', a, T.stone, false)
      for (let j = 0; j < 26; j++) {
        let q = off(p, a, (j - 12.5) * 0.461, 0)
        shrub(m, q, 0.236, 0.62, 0.31 + rng() * 0.13, j % 3 ? '687b37' : '737c39', 7)
      }
    }
  }
  // White pedestrian anti-parking bollards and a short central divider.
  for (let side of [-1, 1])
    for (let i = 0; i < 11; i++) {
      let q = off([19, 659], a, side * 29.4, i * 1.9 - 5.3)
      m.pillar(q, 0.129, 0, 0.84, 'e7e5d7', 7, T.metal)
      m.pillar(q, 0.134, 0.61, 0.724, 'af353a', 7, T.metal)
    }
}
// Avoid dense, painted discs. Small flowers and grass blades are generated as view-dependent instances.
