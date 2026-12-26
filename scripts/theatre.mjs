import { T, PI, rect, edges, off, at, along, tint } from './geometry.mjs'
/** The urban-facing side of the arts centre. Location is fixed by OSM way 1580412780.
 * Portal bays are based on the ECNU opening photographs, the silhouette behind them is estimated.
 */
export function theatre(m, b, lod, signs) {
  const poly = b.rings[0]
  const west = edges(poly)
  const e = west.reduce((u, v) => (u.c[0] > v.c[0] ? u : v))
  const a = e.a
  const p = (x, z) => off(e.c, a, x, z)
  const silver = 'b5bdc0',
    trim = 'dee0dc',
    navy = '344956',
    glass = '547383'
  const outline = poly[0]
  m.solid(poly, 0.085, 16.8, silver, '9ea8aa', T.metal, T.roof)
  for (let edge of west) {
    if (edge === e) continue
    const L = edge.len
    for (let i = 0; i < 3; i++) {
      let y = 1.65 + i * 4.38
      if (edge.c[1] > -665 || edge.c[0] < 94) {
        m.panel(edge.point(L * 0.5, 0.081), edge.a, L - 0.85, y, y + 2.7, navy, T.glass, 0.26 + i * 0.27)
        for (let j = 2; j < L; j += 2.42)
          m.panel(edge.point(j, 0.16), edge.a, 0.083, y, y + 2.7, 'd3dbda', T.metal)
      }
    }
    if (lod)
      for (let j = 0; j < L - 0.05; j += 0.85) {
        m.panel(edge.point(j, 0.19), edge.a, 0.18, 13.9, 16.7, '899397', T.metal)
        if (edge.c[1] < -680) m.panel(edge.point(j, 0.181), edge.a, 0.078, 0.25, 13.9, '858d8e', T.metal)
      }
    m.box(edge.c, L + 0.25, 0.54, 16.67, 17.05, trim, edge.a, T.metal, false)
  }
  const wid = e.len - 6
  m.panel(p(0, 0.25), a, wid, 0.15, 16.2, glass, T.glass, 0.58)
  for (let i = 0; i <= 30; i++) {
    const x = -wid * 0.5 + (wid * i) / 30
    m.box(p(x, 0.31), 0.127, 0.3, 0.18, 16.7, '41515a', a, T.metal, false)
  }
  for (let y of [3.16, 5.93, 8.73, 11.6, 14.5]) m.box(p(0, 0.4), wid, 0.25, y, y + 0.14, navy, a, T.metal)
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 9.17
    const lo = p(x, 4.58)
    m.box(lo, 1.14, 1.46, 0.14, 18.8, 'e0dfd8', a, T.wall)
    if (lod)
      for (let k = 1; k < 13; k++) m.box(lo, 1.148, 1.465, k * 1.42, k * 1.42 + 0.035, 'a9a9a2', a, T.wall)
    if (i < 8) {
      const door = p(x + 4.59, 0.63)
      m.panel(door, a, 6.48, 0.38, 3.16, '293b46', T.glass, 0.93)
      m.box(p(x + 4.59, 0.69), 6.5, 0.31, 3.16, 3.45, 'a4a29a', a, T.metal)
      if (lod)
        for (let j = -2; j <= 2; j++)
          m.box(p(x + 4.59 + j * 1.2, 0.8), 0.074, 0.16, 0.43, 3.2, 'aab2b4', a, T.metal)
    }
  }
  // Broad shallow stair, folded silver fly roof and dark soffit.
  for (let i = 0; i < 4; i++)
    m.box(
      p(0, 4.38 - i * 0.21),
      wid + 4,
      8.21 - i * 0.43,
      0.057,
      0.145 + i * 0.105,
      'c2c1bf',
      a,
      T.stone,
      false,
    )
  m.box(p(0, 1.7), e.len + 2, 14.76, 17.81, 18.94, '545b60', a, T.metal)
  m.box(p(0, 1.7), e.len + 2.65, 15.28, 18.92, 19.46, 'd3dadd', a, T.metal)
  for (let j = -4; j < 4; j++)
    m.box(p((j + 0.5) * 9.17, 5.11), 4.61, 0.21, 17.63, 17.8, 'ffecd3', a, T.lamp)
  m.box(p(0, 4.77), 30.7, 0.26, 14.39, 16.93, '636d71', a, T.metal)
  if (!lod) signs.push({ id: b.id, text: b.name, p: p(0, 4.95), a, y: 15.69, w: 26, h: 2.18, light: true })
  // The central fly tower is set back from the main public elevation.
  m.box(p(-1, -33), 48, 37, 16.75, 25, 'a3afb3', a, T.metal)
  m.box(p(-1, -33), 48.8, 37.85, 24.98, 25.55, 'bcc5c6', a, T.roof)
  for (let i = 0; i < 6; i++) {
    const q = p(-20 + i * 7.5, -33)
    m.box(q, 5.7, 27.2, 25.55, 25.97, '78868a', a, T.metal)
    for (let j = 0; j < 4; j++)
      m.box(p(-20 + i * 7.5, -44 + j * 7.5), 5.83, 0.15, 25.98, 26.12, 'b4bebd', a, T.metal)
  }
  for (let x of [-24, -12, 0, 12, 24]) {
    m.box(p(x, -9), 7.8, 4.5, 16.8, 18.02, 'adb6b7', a, T.metal)
    if (lod)
      for (let f = -3; f <= 3; f++) m.box(p(x + f, -9), 0.25, 3.67, 18.02, 18.09, '626d70', a, T.metal)
  }
}
