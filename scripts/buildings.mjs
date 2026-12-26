import {
  Batch,
  T,
  PI,
  TAU,
  off,
  at,
  circle,
  rect,
  dist,
  angle,
  along,
  edges,
  random,
  tint,
} from './geometry.mjs'
import { northRoof, entryDetails, mainGlassBay, flutedWall } from './identity.mjs'
import { theatre } from './theatre.mjs'
const palettes = {
  teaching: ['b86148', 'f1ebdc', '557581', 'b8b4a7', 3.35, 0.78, 0.59],
  science: ['cba17e', 'e2d2b7', '55737b', 'b0aba0', 3.55, 0.65, 0.56],
  arts: ['bba083', 'e3d4bd', '50656b', 'a8a69e', 3.45, 0.69, 0.52],
  research: ['d3b89f', 'f0ddc0', '54737f', 'b7b4aa', 3.9, 0.7, 0.57],
  humanities: ['dfddd3', 'f5f3ec', '649397', 'b7bcb7', 3.55, 0.54, 0.56],
  finance: ['d9d7cf', 'eeece6', '759096', 'b2b6b4', 3.5, 0.77, 0.6],
  language: ['e1dfd9', 'edebe2', '517a88', 'a7adae', 3.3, 0.6, 0.65],
  lab: ['b98f7f', 'efdac4', '536b74', 'b2ada3', 3.5, 0.66, 0.55],
  law: ['d3baa8', 'f0e5d0', '60767b', 'bbb6ae', 3.54, 0.6, 0.58],
  coast: ['d3d4d2', 'f3f2eb', '7195a0', 'bdc0bc', 3.02, 0.65, 0.69],
  info: ['e1dfd6', 'f3f2ec', '66848e', 'acaeac', 3.45, 0.67, 0.63],
  admin: ['dcded9', 'f2f0ed', '5a818d', 'b7bebc', 3.3, 0.82, 0.69],
  math: ['e5e3da', 'f9f7ef', '506f7e', 'b8bbb9', 3.35, 0.57, 0.62],
  greenchem: ['e0e2de', 'f1f2ee', '496472', 'aab0b2', 2.76, 0.87, 0.75],
  food: ['c08c72', 'e7d4bb', '637678', '9e9b94', 3.4, 0.68, 0.69],
  activity: ['cca285', 'ecd8bd', '617680', 'b4b4a9', 3.4, 0.73, 0.63],
  dorm: ['d49c95', 'f5f1e6', '66838a', 'a7a6a0', 3.58, 0.66, 0.63],
  grad: ['c9a283', 'ebe2d3', '687d85', '9c9084', 3.58, 0.65, 0.58],
  faculty: ['bdab90', 'ded1b9', '606f73', 'a2a095', 3.35, 0.56, 0.59],
  guest: ['cdab92', 'eadac6', '6f787a', 'aba598', 3.22, 0.63, 0.64],
  theatre: ['c9b9ad', 'efe8da', '7896a1', 'aaa5a1', 3.1, 0.6, 0.58],
  union: ['e1dfd3', 'f6f6ef', '5e8386', 'b1b7ad', 3.38, 0.79, 0.65],
  service: ['c2ae99', 'e7e2d9', '53727b', 'a9a69b', 3.22, 0.51, 0.55],
}
const has = (r, p) => {
  let inside = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    let a = r[i],
      b = r[j]
    if (a[1] > p[1] != b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside
  }
  return inside
}
const fits = (poly, r) => r.every(p => has(poly[0], p) && !poly.slice(1).some(h => has(h, p)))
const idSeed = b => [...b.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 24)
const frame = 'dce2de',
  iron = '606763'
function rooftop(m, poly, H, all, b, rng, lod, roofColor) {
  const major = all.filter(q => !q.inner).sort((q, r) => r.len - q.len)[0]
  if (!major) return
  const pt = (x, z) => major.point(x, -z)
  const { len: L, a } = major
  const kind = b.profile
  const dorm = ['dorm', 'grad', 'faculty'].includes(kind)
  const h = dorm ? 2.15 : 2.75
  const long = kind === 'greenchem'
  if (long && L > 68) {
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 2; j++) {
        const p = pt(4 + i * 3.8, 6 + 9 * j)
        if (!fits(poly, rect(p, 3, 4, a))) continue
        m.box(p, 2.96, 4.6, H, H + 1.78, 'b8bdbb', a, T.metal, false)
        m.pillar(p, 0.93, H + 1.6, H + 2.85, 'dfdfd8', lod ? 12 : 6, T.metal)
        m.plane([circle(p, 0.88, 12)], H + 2.88, '858884', T.metal)
        if (lod) {
          m.pillar(pt(4 + i * 3.8, 8.9 + 9 * j), 0.32, H, H + 3.95, 'c7cbca', 10, T.metal)
          m.box(pt(4 + i * 3.8, 8.9 + 9 * j), 0.85, 0.85, H + 3.85, H + 4.03, '8c908f', a, T.metal)
        }
      }
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        m.box(pt(79 + i * 4.2, 5 + j * 4.5), 3.85, 3.4, H + 0.2, H + 0.95, '435a68', a, T.metal)
      }
    return
  }
  let used = []
  for (let j = 0; j < all.length; j++) {
    const e = all[j]
    if (e.inner || e.len < 21) continue
    const w = Math.min(7.7, e.len * 0.28),
      d = 5.2
    for (let t of e.len > 53 ? [0.24, 0.77] : [0.5]) {
      const p = e.point(e.len * t, -5.3)
      if (!fits(poly, rect(p, w + 0.8, d + 0.9, e.a)) || used.some(v => dist(p, v) < 15)) continue
      used.push(p)
      m.box(p, w, d, H - 0.04, H + h, 'b7b6ae', e.a, T.wall, false)
      m.box(p, w + 0.42, d + 0.42, H + h - 0.11, H + h + 0.14, 'd2d4cb', e.a, T.roof)
      if (lod) {
        for (let y = 0; y < 4; y++)
          m.panel(
            off(p, e.a, 0, d * 0.5 + 0.037),
            e.a,
            w * 0.73,
            H + 0.7 + y * 0.24,
            H + 0.83 + y * 0.24,
            '6d7473',
            T.metal,
          )
        m.box(off(p, e.a, 0.8, 0), 1.1, 1.3, H + h + 0.14, H + h + 0.65, '909895', e.a, T.metal)
      }
    }
  }
  if (L < 20) return
  let maxUnits = dorm ? 5 : 11
  for (let i = 0; i < maxUnits; i++) {
    const p = pt(5.4 + i * 3.24, 4.2)
    if (!fits(poly, rect(p, 3.1, 2.5, a)) || used.some(v => dist(p, v) < 6)) continue
    m.box(p, 2.21, 1.82, H, H + 0.86, '989f9f', a, T.metal, false)
    m.box(p, 2.3, 1.9, H + 0.86, H + 1, 'd0d1c9', a, T.metal, false)
    if (lod) {
      for (let j of [-0.54, 0.54]) m.plane([circle(off(p, a, j, 0), 0.4, 10)], H + 1.02, '737c7a', T.metal)
      m.box(off(p, a, 0, -1.12), 3.21, 0.25, H + 0.06, H + 0.35, 'a8aaa7', a, T.metal)
    }
  }
  if (kind === 'union' || kind === 'teaching' || kind === 'research' || kind === 'info') {
    let c = pt(L * 0.55, 11)
    if (fits(poly, rect(c, 15, 6, a))) {
      m.box(c, 15, 5.8, H + 0.1, H + 1.07, '7c929b', a, T.metal)
      for (let j = -7; j <= 7; j += 1.4)
        m.box(off(c, a, j, 0), 0.09, 5.95, H + 1.054, H + 1.19, 'dce0da', a, T.metal)
    }
  }
}
function entrance(m, b, e, fl, rng, lod, accent, mainWidth, glass, signs) {
  const kind = b.profile,
    L = e.len,
    front = e.c,
    a = e.a
  const dorm = ['dorm', 'grad', 'faculty'].includes(kind)
  const large = [
    'admin',
    'finance',
    'humanities',
    'info',
    'teaching',
    'research',
    'greenchem',
    'math',
    'language',
    'union',
  ].includes(kind)
  const w = Math.min(L - 0.78, large ? Math.max(10, Math.min(21, L * 0.35)) : dorm ? 4.6 : 8.2)
  const d = large ? 3.4 : 2.35
  const point = (x, z) => off(front, a, x, z)
  const top = large ? fl * 1.86 : fl * 0.84
  const col = 'eceae0'
  m.panel(point(0, 0.245), a, w, 0, top, '435c66', T.glass, 0.26)
  m.box(point(0, d / 2), w + 0.68, d, 0.11, 0.4, accent, a, T.stone)
  for (let i = 0; i < 3; i++)
    m.box(
      point(0, d + 0.5 - i * 0.33),
      w + 0.46,
      0.39,
      0.01,
      0.15 + 0.114 * i,
      'b6b7af',
      a,
      T.paving,
      false,
    )
  if (large) {
    m.box(point(0, 0.52), w + 0.36, 1.06, top, top + 0.48, col, a, T.wall)
    for (const side of [-1, 1]) {
      m.box(point((w / 2 + 0.02) * side, 0.54), 0.56, 1.12, 0.05, top, accent, a, T.wall)
      if (kind === 'teaching')
        m.box(point((w / 2 - 0.95) * side, d - 0.43), 0.53, 0.56, 0.27, top + 0.29, col, a, T.wall)
    }
    if (kind === 'teaching') m.box(point(0, 1.5), w + 0.8, 3.56, top + 0.35, top + 0.62, col, a, T.roof)
    const bays = Math.round(w / 1.55)
    for (let i = 1; i < bays; i++)
      m.box(point(-w / 2 + (w * i) / bays, 0.33), 0.096, 0.19, fl * 0.77, top, frame, a, T.metal)
    for (let y = fl; y < top - 0.15; y += 1.3)
      m.box(point(0, 0.33), w, 0.11, y, y + 0.095, frame, a, T.metal)
  }
  let aw = dorm ? w : Math.min(w, 12)
  m.box(
    point(0, d / 2 + 0.4),
    aw + 0.46,
    d + 0.58,
    fl * 0.79,
    fl * 0.84,
    large ? '6e878d' : col,
    a,
    T.metal,
  )
  m.box(point(0, d + 0.66), aw + 0.65, 0.22, fl * 0.72, fl * 0.84, col, a, T.metal)
  for (const j of [-1, 1]) {
    if (kind !== 'teaching' || !large)
      m.pillar(point(j * (aw / 2 - 0.35), d - 0.4), dorm ? 0.12 : 0.176, 0.15, fl * 0.8, col, lod ? 10 : 6)
    if (lod)
      m.rod(
        at(point(j * aw * 0.34, 0.22), fl * 1.19),
        at(point(j * aw * 0.34, d + 0.5), fl * 0.84),
        0.038,
        0.038,
        iron,
        6,
        T.metal,
      )
  }
  for (let x = -1; x <= 1; x += 2) {
    m.panel(point(x * 0.76, 0.4), a, 1.46, 0.36, fl * 0.74, '3d5259', T.glass, 0.8)
    if (lod) m.box(point(x * 0.22, 0.53), 0.044, 0.06, 1.05, 1.84, 'e8ece4', a, T.metal)
  }
  if (lod)
    for (let x = -w / 2 + 0.11; x < w / 2; x += 1.49) {
      m.box(point(x, 0.42), 0.07, 0.09, 0.34, fl * 0.78, frame, a, T.metal)
    }
  entryDetails(m, b, e, fl, w, lod, signs)
  let board = large ? Math.min(9, aw) : Math.min(6, aw)
  let h = large ? 0.94 : 0.62
  let level = fl * 0.84 + h * 0.5 + 0.01
  m.box(point(0, 0.48), board, 0.33, level - h / 2, level + h / 2, dorm ? '914435' : 'dfdfd6', a, T.wall)
  if (!lod)
    signs.push({
      id: b.id,
      p: point(0, 0.67).map(v => +v.toFixed(3)),
      a: +a.toFixed(5),
      y: +level.toFixed(2),
      w: board,
      h,
      light: dorm,
    })
}
function wing(m, b, poly, tag, floors, H, palette, lod, rng, signs, allowEntry = true) {
  const kind = tag,
    dorm = ['dorm', 'grad', 'faculty'].includes(kind),
    teaching = kind === 'teaching',
    glassTower = kind === 'greenchem',
    angled = kind === 'admin'
  let [wall, trim, glass, roof, step, ww, wh] = palette
  let ntag = teaching ? 16 : kind === 'lab' || kind === 'food' || kind === 'arts' ? T.brick : T.wall
  const dormRoof = kind === 'dorm' && b.center[0] > -392
  if (dormRoof) {
    wall = 'e4e0d5'
    roof = '887371'
  }
  const light = [
    'finance',
    'math',
    'humanities',
    'info',
    'language',
    'coast',
    'admin',
    'greenchem',
  ].includes(kind)
  const all = edges(poly)
  const centre = b.center,
    ref = b.access || [centre[0], centre[1] + 60]
  const candidates = all
    .filter(e => !e.inner && e.len > 10)
    .map(e => {
      let to = angle(e.c, ref)
      return [e, Math.min(60, e.len) * 0.68 + Math.cos(to - e.a - PI / 2) * 30 - dist(ref, e.c) * 0.39]
    })
    .sort((p, q) => q[1] - p[1])
  const front = candidates[0]?.[0]
  let fh = (H - 0.4) / floors
  m.solid(poly, 0, H, wall, roof, ntag, T.roof)
  if (!dormRoof) m.rim(poly, 0.35, 0.04, H - 0.1, H + 0.31, trim, T.wall)
  if (lod) {
    if (!dormRoof) m.rim(poly, 0.13, -0.03, H + 0.29, H + 0.45, 'e3e2d7', T.metal)
    m.rim(poly, 0.49, 0.045, 0.14, 0.45, '858781', T.plinth)
  }
  for (const e of all) {
    let { a, len: L, c, point } = e
    if (L < 0.8) continue
    if (L < 2.46 && !(angled && L > 1.3)) {
      if (lod) m.panel(point(L * 0.5, 0.02), a, L, 0.25, H - 0.3, tint(wall, 0.92), ntag)
      continue
    }
    let entranceWidth =
      e === front && allowEntry ? Math.min(L - 0.5, dorm ? 4.0 : Math.max(7.8, Math.min(21, L * 0.35))) : 0
    const count = Math.max(1, Math.round((L - 0.52) / step))
    const delta = (L - 0.52) / count
    const special = (kind === 'language' || kind === 'coast') && L > 25
    const balconies = dorm && !e.inner && L >= 13 && (Math.cos(a) > 0.38 || L > 43)
    const fm = teaching || kind === 'admin' || glassTower || kind === 'union'
    const upper = dormRoof ? H - 3.21 : H
    const glassStrip = kind === 'food' && L > 11 && L < 28
    let w = Math.min(delta - 0.25, delta * (special ? 0.72 : balconies ? 0.87 : glassStrip ? 0.95 : ww))
    if (fm && L > 9) w = delta * 0.89
    if (w < 0.43) continue
    // Continuous structural spandrels, with real offsets at pedestrian range.
    for (let r = 0; r < floors; r++) {
      if (dormRoof && r === floors - 1) continue
      let y = 0.21 + r * fh
      if (lod && L > 4) {
        const belt = teaching || dorm || angled || glassTower
        if (belt || r === 0 || r === floors - 1) {
          const d = dorm ? 0.39 : 0.26
          m.box(point(L / 2, d * 0.37), L + 0.06, d, y + fh - 0.025, y + fh + 0.13, trim, a, T.wall)
        }
      } else if (dorm || fm || r === floors - 1) {
        m.panel(point(L / 2, 0.039), a, L, y + fh - 0.05, y + fh + 0.12, trim, T.wall)
      }
      const winBase = y + fh * (dorm ? 0.24 : glassTower ? 0.12 : fm ? 0.21 : 0.25)
      let winTop = Math.min(y + fh * 0.92, winBase + fh * (r === 0 && light ? 0.65 : wh))
      if (angled) winTop = y + fh * 0.91
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) * delta + 0.26
        const variation = rng()
        if (
          entranceWidth &&
          r < (light || teaching || kind === 'union' ? 2 : 1) &&
          Math.abs(t - L / 2) < entranceWidth * 0.5 + 0.2
        )
          continue
        const stair =
          j % 8 === 1 && count > 6 && !glassTower && !teaching && kind !== 'admin' && kind !== 'coast'
        let xw = stair ? w * 0.6 : w
        let bottom = stair ? y + 0.16 : winBase,
          top = stair ? y + fh - 0.04 : winTop
        const base = point(t, lod ? 0.078 : 0.09)
        let col = tint(glass, 0.75 + 0.37 * variation)
        if (lod) {
          m.panel(point(t, 0.04), a, xw + 0.16, bottom - 0.095, top + 0.096, '384c52', T.metal)
          m.panel(base, a, xw, bottom, top, col, T.glass, variation)
          const vertical = xw > 2.35 ? 3 : 2
          for (let k = 1; k < vertical; k++) {
            const z = t + xw * (k / vertical - 0.5)
            m.panel(point(z, 0.099), a, 0.065, bottom - 0.04, top + 0.035, frame, T.metal)
          }
          const trans = top - (top - bottom) * 0.31
          m.panel(point(t, 0.105), a, xw, trans, trans + 0.047, frame, T.metal)
          if (!glassTower) {
            m.box(point(t, 0.14), xw + 0.27, 0.3, bottom - 0.13, bottom - 0.032, trim, a, T.wall)
            if (teaching || kind === 'lab' || kind === 'research')
              m.box(point(t, 0.195), xw + 0.28, 0.41, top + 0.047, top + 0.172, trim, a, T.wall)
          }
          if ((teaching || light || glassTower) && xw > 1.6) {
            m.box(
              point(t - xw * 0.5 - 0.11, 0.132),
              glassTower ? 0.29 : 0.16,
              glassTower ? 0.59 : 0.31,
              y,
              y + fh,
              trim,
              a,
              T.wall,
              false,
            )
          }
          if ((dorm || kind === 'lab' || kind === 'arts') && variation > 0.55 && r > 0 && !balconies) {
            let bp = point(t + 0.48, 0.285)
            m.box(bp, 0.87, 0.54, bottom - 0.57, bottom - 0.08, 'cccec7', a, T.metal)
            m.panel(point(t + 0.48, 0.565), a, 0.63, bottom - 0.515, bottom - 0.169, '969d9d', T.metal)
          }
        } else {
          m.panel(base, a, xw, bottom, top, col, T.glass, variation)
          if (!balconies && xw > 1.89)
            m.panel(point(t, 0.128), a, 0.074, bottom, top, tint(trim, 0.84), T.metal)
        }
        if (balconies && r > 0 && !stair) {
          let y0 = y + 0.05
          if (lod) {
            m.box(point(t, 0.51), delta - 0.12, 1.03, y0, y0 + 0.16, trim, a, T.wall)
            m.box(
              point(t, 1.01),
              delta - 0.15,
              0.16,
              y0 + 0.16,
              y0 + 0.78,
              dormRoof ? 'eeece5' : wall,
              a,
              T.wall,
            )
            m.box(point(t, 1.025), delta - 0.1, 0.09, y0 + 1.03, y0 + 1.1, iron, a, T.metal)
            for (let v of [-0.42, -0.14, 0.14, 0.42])
              m.box(point(t + v * delta, 1.025), 0.052, 0.055, y0 + 0.72, y0 + 1.08, iron, a, T.metal)
            m.box(point(t - delta * 0.47, 0.5), 0.15, 1.08, y0 + 0.14, y + fh + 0.1, trim, a, T.wall)
          } else {
            m.panel(point(t, 0.78), a, delta - 0.09, y0, y0 + 0.75, tint(wall, 0.973), T.wall)
            m.panel(point(t, 0.8), a, delta - 0.05, y0 + 0.7, y0 + 0.83, trim, T.wall)
          }
        }
      }
    }
    if (glassTower || teaching || dorm || light) {
      for (let j = 0; j <= count; j++) {
        let x = 0.26 + j * delta
        if (dorm && j % 3 !== 0 && j !== count) continue
        if (!glassTower && !dorm && j % 4 !== 0 && j !== count) continue
        if (entranceWidth && Math.abs(x - L / 2) < entranceWidth * 0.5) continue
        const w = glassTower ? 0.29 : teaching ? 0.34 : dorm ? 0.39 : 0.24
        if (lod)
          m.box(point(x, 0.115), w, glassTower ? 0.62 : 0.36, 0.23, upper + 0.13, trim, a, T.wall, false)
        else m.panel(point(x, 0.16), a, w, 0.16, upper + 0.02, trim, T.wall)
      }
    }
    if ((teaching || kind === 'coast') && L > 20)
      m.box(point(L * 0.5, 0.28), L + 0.64, 1.18, H - 0.62, H - 0.31, trim, a, T.wall)
  }
  if (allowEntry && front) {
    entrance(m, b, front, fh, rng, lod, trim, step, glass, signs)
    if (teaching || kind === 'science') mainGlassBay(m, front, H, fh, kind, lod, wall)
  }
  if (dormRoof) northRoof(m, poly, H, lod, b)
  if (['science', 'humanities', 'research', 'info'].includes(kind)) {
    for (let e of all)
      if (e !== front && !e.inner && e.len > 14 && e.len < 36) flutedWall(m, e, H, fh, lod, kind)
  }
  rooftop(m, poly, H, all, b, rng, lod, roof)
}
function gate(m, b, lod, signs) {
  const c = b.center,
    a = b.angle,
    p = (x, z = 0) => off(c, a, x, z)
  const east = b.profile === 'eastgate'
  const cream = east ? 'ece8e1' : 'b3aaa1'
  if (east) {
    for (let pos of [-10.4, -5.1, 5.1, 10.4]) {
      let h = Math.abs(pos) < 6 ? 6.5 : 4.8
      m.box(p(pos), 1.43, 1.53, 0.04, h, cream, a, T.wall)
      m.box(p(pos), 1.7, 1.8, 0.05, 0.68, 'cac1b6', a, T.stone)
      m.box(p(pos), 1.85, 1.86, h - 0.26, h + 0.04, 'e0d8cd', a, T.wall)
      m.box(p(pos), 2.07, 1.95, h + 0.05, h + 0.22, cream, a, T.wall)
      for (let i = 0.94; i < h - 0.36; i += 0.65)
        m.box(p(pos), 1.445, 1.54, i, i + 0.022, 'bbb3aa', a, T.stone)
    }
    // Curved wrought-iron leaves are shown open and folded back along the passage.
    for (const side of [-1, 1]) {
      let last
      for (let i = 0; i <= 22; i++) {
        let x = side * (4.18 - i * 0.012),
          z = -0.04 - i * 0.175,
          h = 3.8 + Math.cos((i * PI) / 22) * -0.48
        m.pillar(p(x, z), 0.033, 0.2, h, '33393b', lod ? 7 : 4, T.metal)
        if (last)
          for (let o of [0, -0.3])
            m.rod(at(last.p, last.h + o), at(p(x, z), h + o), 0.07, 0.07, '303738', 6)
        last = { p: p(x, z), h }
      }
      m.box(p(side * 4.05, -2), 0.09, 3.94, 0.22, 0.38, '303738', a, T.metal)
      m.box(p(side * 15), 8, 1, 0.12, 0.69, 'c3bbb0', a, T.stone)
      for (let i = 0; i < 31; i++)
        m.pillar(p(side * (11.2 + i * 0.25)), 0.026, 0.63, 2.57, '313a38', 5, T.metal)
      m.box(p(side * 15), 8, 0.12, 2.31, 2.43, '35403e', a, T.metal)
    }
    if (!lod)
      signs.push({
        id: b.id,
        text: '华东师范大学',
        vertical: true,
        p: p(5.1, 0.79),
        y: 3.34,
        h: 4.52,
        w: 1.01,
        a,
        light: false,
      })
  } else {
    for (let side of [-1, 1]) {
      m.box(p(side * 5.5), 1.31, 1.35, 0, 4.16, cream, a, T.stone)
      m.box(p(side * 5.5), 1.58, 1.64, 4.16, 4.31, 'd8d5cc', a, T.wall)
      for (let i = 0; i < 16; i++)
        m.box(p(side * (6.3 + i * 0.35)), 0.08, 0.1, 0.2, 1.9, '565f60', a, T.metal)
      m.box(p(side * 8.9), 6.5, 0.11, 1.68, 1.79, '5a6160', a, T.metal)
    }
    m.box(p(0), 14.3, 2.2, 4.05, 4.76, '8e6257', a, T.metal)
    if (!lod)
      signs.push({ id: b.id, text: '华东师范大学', p: p(0, 1.12), y: 4.38, h: 0.6, w: 6, a, light: true })
  }
}
function diningRoof(m, b, lod) {
  let poly = b.rings[0],
    H = b.height,
    c = b.center
  const p = [-358.5, 389]
  if (b.id === 'w288194924') {
    const roof = circle(p, 16.4, 50, 0, 27.7)
    m.solid([roof], H - 0.37, H + 0.19, 'ddd5c5', 'b7b7ae', T.metal, T.roof)
    for (let t of [-1.27, -0.68, -0.17, 0.34, 0.91]) {
      let q = off(p, 0, 16.2 * Math.cos(t), 27 * Math.sin(t))
      m.pillar(q, 0.56, 0.11, H, 'c6cbcb', lod ? 14 : 8, T.metal)
    }
  }
  if (b.id === 'w293675413') {
    m.box([125, -163], 25, 14, H - 0.04, H + 1.19, '6d8187', -0.26, T.metal)
    for (let i = 0; i < 9; i++)
      m.box(off([125, -163], -0.26, -12 + i * 3, 0), 0.15, 15, H + 1.19, H + 1.46, 'b8bdbc', -0.26, T.metal)
  }
}
export function building(m, b, lod, signs) {
  const k = b.profile,
    rng = random(idSeed(b))
  if (k.endsWith('gate')) {
    gate(m, b, lod, signs)
    return
  }
  if (k === 'theatre') {
    theatre(m, b, lod, signs)
    return
  }
  const pal = palettes[k] || palettes.service
  let palette = [...pal]
  if (k === 'lab')
    palette[0] = b.id === 'w288190689' ? 'bf857e' : b.id === 'w288190687' ? 'c5a185' : 'bca189'
  if (k === 'teaching')
    palette[0] = { w288190693: 'c57251', w288190692: 'bd6245', w288190683: 'ae5d49', w288190684: 'bd6b55' }[
      b.id
    ]
  for (let i = 0; i < b.rings.length; i++) {
    const poly = b.rings[i]
    if (k === 'greenchem' && i === 2) {
      wing(m, b, poly, 'finance', 3, 13.3, palettes.language, lod, rng, signs, false)
      for (let e of edges(poly).filter(q => q.c[0] > -110 && q.len < 23)) {
        m.panel(e.point(e.len * 0.5, 0.44), e.a, e.len, 1.3, 12.9, '53737e', T.glass, 0.32)
      }
    } else wing(m, b, poly, k, b.levels, b.height, palette, lod, rng, signs, i === 0)
  }
  if (k === 'food') diningRoof(m, b, lod)
}
export const separate = [
  'southgate',
  'westgate',
  'library',
  'physics',
  'optics',
  'stand',
  'gym',
  'union',
  'xiayu',
  'admin',
  'teaching',
  'coast',
  'greenchem',
  'language',
  'finance',
  'humanities',
]
