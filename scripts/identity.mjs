/** Photo-based exterior exceptions. Use measured footprint edges to orient the repeating modules.
 * Rounded dormer windows and the north roof apron are visible across the river in the ECNU walk footage.
 */
import { T, PI, TAU, off, at, circle, rect, edges, random, tint, angle, dist } from './geometry.mjs'
function frontPolygon(m, e, list, col, tag = T.wall, seed = 0) {
  const xyz = list.map(([u, y, d]) => at(e.point(u, d), y))
  for (let j = 1; j < xyz.length - 1; j++) {
    const [a, b, c] = [xyz[0], xyz[j], xyz[j + 1]]
    const n = [-Math.sin(e.a), 0, Math.cos(e.a)],
      k = m.p.length / 3
    m.vertex(a, n, col, tag, seed)
    m.vertex(b, n, col, tag, seed)
    m.vertex(c, n, col, tag, seed)
    m.i.push(k, k + 1, k + 2)
  }
}
function dormer(m, e, H, u, w, lod, accent) {
  const z = 0.375,
    base = H - 3.1,
    half = w * 0.5
  const corners = [
    [-1, 0.08],
    [1, 0.08],
    [1, 1.88],
    [0.77, 2.36],
    [0.54, 2.57],
    [-0.54, 2.57],
    [-0.77, 2.36],
    [-1, 1.88],
  ]
  const face = (scale = 0.97, d = 0) =>
    corners.map(([t, v]) => [u + t * half * scale, base + 1.25 + (v - 1.25) * scale, z + d])
  frontPolygon(m, e, face(1.03, 0.055), 'f8f7ea')
  frontPolygon(m, e, face(0.86, 0.095), '577987', T.glass, (u * 0.957) % 1)
  for (let n = 1; n <= 5; n++) {
    const a = corners[n],
      b = corners[n + 1],
      v1 = base + a[1] * 1.03,
      v2 = base + b[1] * 1.03
    const left = e.point(u + a[0] * half, z),
      right = e.point(u + b[0] * half, z)
    const p = e.point(u + a[0] * half, z - 1),
      q = e.point(u + b[0] * half, z - 1)
    m.quad(at(left, v1), at(p, v1), at(q, v2), at(right, v2), 'e0e0d7', T.wall)
  }
  if (lod) {
    m.box(e.point(u, z + 0.14), w * 0.97, 0.33, base + 0.08, base + 0.19, 'c4cccb', e.a, T.wall)
    for (let x = -0.5; x <= 0.51; x += 0.5)
      m.panel(e.point(u + x * half, z + 0.18), e.a, 0.061, base + 0.18, base + 2.25, 'c9d2d3', T.metal)
    m.panel(e.point(u, z + 0.185), e.a, w * 0.84, base + 1.61, base + 1.7, 'e4e9e5', T.metal)
  }
}
export function northRoof(m, poly, H, lod, b) {
  const mature = b.profile === 'dorm',
    a = edges(poly)
  const brown = b.center[0] < -150 ? '674543' : '6e4448'
  const top = H + 0.53
  for (let e of a) {
    if (e.inner || e.len < 1.88) continue
    const L = e.len
    m.box(e.point(L * 0.5, 0.14), L + 0.25, 0.52, H - 3.32, H - 3.1, 'f0ebdf', e.a, T.wall)
    const s = e.point(-0.07, 0.31),
      t = e.point(L + 0.07, 0.31),
      u = e.point(-0.04, -0.47),
      v = e.point(L + 0.04, -0.47)
    m.quad(at(s, H - 3.1), at(t, H - 3.1), at(v, top), at(u, top), brown, T.roof)
    m.box(e.point(L * 0.5, -0.28), L + 0.18, 0.59, top - 0.08, top + 0.14, '84716d', e.a, T.roof)
    if (L < 5) continue
    let count = Math.max(1, Math.floor(L / (L < 13 ? 4.4 : 5.9))),
      delta = L / count
    for (let j = 0; j < count; j++) {
      const w = Math.min(delta - 1.13, 4.98)
      dormer(m, e, H, (j + 0.5) * delta, w, lod, brown)
      if (lod) {
        for (let v of [-1, 1])
          m.box(
            e.point((j + 0.5) * delta + v * w * 0.49, 0.28),
            0.12,
            0.42,
            H - 3,
            H - 1.42,
            'e4dfd9',
            e.a,
            T.wall,
          )
      }
    }
  }
  // Small stair towers with pyramidal tile caps, set back from the eaves.
  const longest = a.filter(e => !e.inner).sort((e, f) => f.len - e.len)[0]
  if (longest && longest.len > 23 && mature) {
    const p = longest.point(5.45, -4.75)
    m.box(p, 3.96, 3.96, H, H + 2.6, 'e7e2d9', longest.a, T.wall)
    m.box(p, 4.46, 4.46, H + 2.52, H + 2.84, 'fbf9ef', longest.a, T.wall)
    const base = rect(p, 5.05, 5.05, longest.a),
      tip = rect(p, 1.34, 1.34, longest.a)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      m.quad(
        at(base[j], H + 2.78),
        at(base[i], H + 2.78),
        at(tip[i], H + 3.87),
        at(tip[j], H + 3.87),
        brown,
        T.roof,
      )
    }
    m.plane([tip], H + 3.87, '775754', T.roof)
  }
}
export function mainGlassBay(m, e, H, fh, stage, lod, shade = 'ad5f43') {
  const w = Math.min(e.len * 0.69, 12.8)
  if (w < 5) return
  let p = (x, z) => e.point(e.len * 0.5 + x, z)
  if (stage === 'science') {
    // Slim punched lights in the tall sandstone infill over the recess.
    m.panel(p(0, 0.235), e.a, w + 0.84, fh * 1.91, H - 0.58, 'd0a582', T.wall)
    for (let i = -4; i <= 4; i++)
      for (let j = 2; j < 5; j++) {
        m.panel(
          p((i * w) / 9, 0.27),
          e.a,
          0.53,
          j * fh + 0.54,
          (j + 1) * fh - 0.54,
          '42565a',
          T.glass,
          0.37,
        )
      }
    return
  }
  m.panel(p(0, 0.42), e.a, w, fh * 1.92, H - 0.65, shade, T.wall)
  const ww = w - 1.32
  m.panel(p(0, 0.47), e.a, ww, fh * 1.92, H - 0.76, '739098', T.glass, 0.75)
  for (let i = -1; i <= 1; i += 2)
    m.box(p(i * (w * 0.5 + 0.05), 0.29), 0.56, 0.82, 0, H - 0.055, shade, e.a, T.wall)
  for (let i = 0; i <= 7; i++)
    m.box(p((i / 7 - 0.5) * ww, 0.5), 0.092, 0.15, fh * 1.94, H - 0.63, 'b2bfc1', e.a, T.metal)
  for (let u = fh * 2; u < H - 0.54; u += fh * 0.5)
    m.box(p(0, 0.55), ww, 0.16, u, u + 0.106, '96a3aa', e.a, T.metal)
  if (lod) {
    for (let i = -1; i <= 1; i += 2) {
      m.rod(
        at(p(i * (w / 2 + 0.41), 0), 0.08),
        at(p(i * (w / 2 + 0.41), 0), H - 0.44),
        0.086,
        0.086,
        'b9c4bc',
        8,
        T.metal,
      )
    }
  }
}
export function entryDetails(m, b, e, fh, w, lod, signs) {
  const k = b.profile
  const p = (x, z) => e.point(e.len * 0.5 + x, z)
  if (k === 'dorm' || k === 'grad') {
    let plate = p(w / 2 + 0.97, 0.36)
    const radius = 0.48
    const origin = at(plate, 3.56),
      n = [-Math.sin(e.a), 0, Math.cos(e.a)]
    for (let j = 0; j < 24; j++) {
      let v = (j * TAU) / 24,
        u = ((j + 1) * TAU) / 24
      let start = m.p.length / 3
      m.vertex(origin, n, 'bdbfbc', T.metal, 0)
      m.vertex(
        at(off(plate, e.a, radius * Math.cos(v), 0), 3.56 + radius * Math.sin(v)),
        n,
        'bdbfbc',
        T.metal,
        0,
      )
      m.vertex(
        at(off(plate, e.a, radius * Math.cos(u), 0), 3.56 + radius * Math.sin(u)),
        n,
        'bdbfbc',
        T.metal,
        0,
      )
      m.i.push(start, start + 1, start + 2)
    }
    if (!lod)
      signs.push({
        id: b.id,
        text: (b.name.match(/[0-9]+/) || [''])[0],
        round: true,
        w: 0.69,
        h: 0.72,
        a: e.a,
        p: p(w / 2 + 0.97, 0.394),
        y: 3.56,
        light: false,
      })
  }
  if (lod) {
    // Metal frames and safety strip of the paired entry doors.
    for (let x = -3; x <= 3; x++)
      m.box(p(x * 0.69, 0.549), 0.045, 0.046, 0.41, fh * 0.75, 'b5bdbc', e.a, T.metal)
    m.panel(p(0, 0.58), e.a, 4.3, 1.39, 1.465, '96383e', T.wall)
    for (const s of [-1, 1]) {
      const q = p(s * (w * 0.5 + 0.52), 1.75)
      if (k === 'teaching' || k === 'humanities' || k === 'science') {
        m.box(q, 1.16, 0.98, 0.09, 0.65, '924c3a', e.a, T.brick)
        m.box(q, 1.21, 1.02, 0.65, 0.71, 'ac634c', e.a, T.brick)
        for (let j = 0; j < 9; j++) {
          const v = off(q, e.a, 0.34 * Math.cos(j * 2.4), 0.28 * Math.sin(j * 2.4))
          m.rod(
            at(v, 0.68),
            at(v, 0.86 + (j % 3) * 0.07),
            0.02,
            0.13,
            j % 3 ? '708a3e' : 'd88a54',
            5,
            T.plain,
          )
        }
      }
    }
  }
}
export function flutedWall(m, e, H, fh, lod, profile) {
  if (e.len < 12) return
  const w = Math.min(18, e.len * 0.62)
  const p = (x, z) => e.point(e.len * 0.5 + x, z)
  const pale = profile === 'science' ? 'cda27e' : 'd0d1c9'
  const dark = profile === 'science' ? '48575b' : '567987'
  m.panel(p(0, 0.23), e.a, w, 0.25, H - 0.52, pale, T.wall)
  for (let i = -Math.floor(w / 3) + 1; i <= Math.floor(w / 3) - 1; i++) {
    for (let y = 0; y < H - 1.3; y += fh) {
      m.panel(
        p(i * 1.48, 0.264),
        e.a,
        0.47,
        y + 0.87,
        y + fh - 0.56,
        dark,
        T.glass,
        Math.abs(Math.sin(i * 3 + y)),
      )
      if (lod) m.box(p(i * 1.48 + 0.295, 0.258), 0.105, 0.17, y + 0.74, y + fh - 0.44, pale, e.a, T.wall)
    }
  }
}
