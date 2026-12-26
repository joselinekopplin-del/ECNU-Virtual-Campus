import {
  Batch,
  T,
  PI,
  TAU,
  off,
  at,
  dist,
  angle,
  along,
  rect,
  circle,
  edges,
  random,
  tint,
  exportBatch,
} from './mesh.mjs'
// Procedural static detail compiler. All geometry is in survey coordinates.
import { gardens } from './gardens.mjs'
const white = 'e4e3d9'
function layout(m, banks, world, cover) {
  for (const poly of cover.ground) {
    m.plane(poly, 0, '9daa73', T.ground)
  }
  for (let g of world.water)
    for (let e of edges(g)) {
      banks.panel(e.c, e.a + PI, e.len, -1.8, 0.012, '87867b', T.bank)
    }
  for (const line of cover.bankEdges)
    for (const e of path(line).segs) {
      banks.box(along(e.p, e.q, 0.5), e.len + 0.078, 0.42, -0.019, 0.148, 'a7a398', e.a, T.stone, false)
    }
  for (const [k, v] of Object.entries(cover.cover)) {
    const [y, c, tag] = {
      asphalt: [0.056, '747574', T.road],
      sakura: [0.088, 'b1695c', T.road],
      side: [0.108, 'c7c3b9', T.paving],
      apron: [0.071, 'b6b1a5', T.stone],
      stone: [0.085, 'd4cec0', T.stone],
      walk: [0.083, 'c7b8a6', T.paving],
    }[k]
    for (let poly of v) {
      m.plane(poly, y, c, tag)
      if (k === 'side' || k === 'stone' || k === 'walk') {
        for (let e of edges(poly)) m.panel(e.c, e.a, e.len, -0.04, y, tint(c, 0.77), T.wall)
      }
    }
  }
  for (let g of cover.plinth) m.solid(g, -0.035, 0.138, 'aca798', 'bcb9ae', T.plinth, T.stone)
  if (!cover.railCuts.length) for (let g of cover.rail) m.plane(g, 0.034, '827c70', T.road)
}
function path(poly) {
  let length = 0
  const segs = poly.slice(1).map((q, i) => {
    let p = poly[i],
      s = length,
      a = angle(p, q),
      len = dist(p, q)
    length += len
    return { p, q, len, a, s }
  })
  return {
    length,
    segs,
    at: (d, z = 0) => {
      let t = segs.find(u => u.s + u.len >= d) || segs.at(-1)
      return [off(t.p, t.a, d - t.s, z), t.a]
    },
  }
}
const flat = (m, p, a, w, d, y, c = 'e3e2d8', tag = T.paint) => m.plane([rect(p, w, d, a)], y, c, tag)
function roadDetail(m, world) {
  const crossings = []
  const avoid = []
  const major = new Set([
    'w131648567',
    'w205195916',
    'w68313508',
    'w131648489',
    'w131648490',
    'w131648496',
    'w131648497',
    'w205196350',
    'w205196352',
    'w1013082419',
    'w1013082421',
    'w131648533',
    'w205196542',
    'w131648495',
    'w131648487',
    'w131648570',
  ])
  for (const r of world.roads)
    if (r.walk && r.kind === 'drive' && r.width >= 6.5) {
      for (let p of [r.p[0], r.p.at(-1)]) avoid.push(p)
    }
  for (const r of world.roads) {
    if ((!major.has(r.id) && r.kind !== 'city') || r.bridge || r.p.length < 2) continue
    const { length, segs, at: spot } = path(r.p),
      city = r.kind === 'city'
    if (length < 9) continue
    let post = city ? 3.96 : 2.56
    for (let q = 4; q < length - 4; q += post * 2.15) {
      let [p, a] = spot(q)
      if (r.id === 'w131648496' && p[1] > -453 && p[1] < -406) continue
      if (!city && avoid.some(c => dist(p, c) < 8)) continue
      flat(m, p, a, post, 0.126, 0.068, city ? 'eeece3' : 'e8dfb4')
    }
    if (city || r.width >= 8.25) {
      for (let e of segs)
        for (let s of [-1, 1]) {
          if (
            e.len < 1.2 ||
            (r.id === 'w131648496' && Math.min(e.p[1], e.q[1]) < -411 && Math.max(e.p[1], e.q[1]) > -449)
          )
            continue
          flat(
            m,
            off(e.p, e.a, e.len * 0.5, s * (r.width * 0.5 - 0.53)),
            e.a,
            e.len - 0.15,
            0.11,
            0.066,
            city ? 'eceadf' : 'e0dfd6',
          )
        }
    }
    if (!city && length > 46) {
      for (let t of [9.6, length - 9.6]) {
        let [p, a] = spot(t)
        if (r.id === 'w131648496' && p[1] > -451 && p[1] < -408) continue
        if (crossings.some(v => dist(p, v) < 24)) continue
        if (Math.abs(p[0]) < 60 && p[1] > 622) continue
        crossings.push(p)
        for (let i = -Math.floor((r.width - 1.5) / 1.56); i <= Math.floor((r.width - 1.5) / 1.56); i++)
          flat(m, off(p, a, 0, i * 0.78), a, 3.2, 0.413, 0.072, 'e7e6de')
      }
    }
  }
  for (let [p, q] of [
    [
      [375.8, -180.4],
      [390.4, -179.6],
    ],
    [
      [396.1, -181.5],
      [408.2, -186],
    ],
  ]) {
    let len = dist(p, q),
      a = angle(p, q)
    for (let x = 0.5; x < len; x += 0.86) flat(m, off(p, a, x, 0), a, 0.44, 3.8, 0.13, white)
  }
  for (let p of [
    [[19, 659], -0.317],
    [[-456, 334], 1.208],
  ]) {
    let w = p[0][1] > 400 ? 22 : 12
    for (let side of [-1, 1])
      for (let z = -2; z < 3; z++)
        flat(m, off(p[0], p[1], side * w + z * 0.88, 12), p[1], 0.46, 3.68, 0.12, white)
  }
  // Raised kerbs and light/dark pavers across the library forecourt.
  const p = [-178.76, 226.26],
    a = -0.317
  for (let z of [14, 20, 26])
    for (let x of [24, 33, 42, 51, 60, 69]) {
      if ((z === 14 && x < 30) || (z === 26 && x < 40)) continue
      const q = off(p, a, x, z)
      let inRoad = world.roads.some(
        r =>
          r.kind === 'drive' &&
          r.p.some(([x, z], i) => {
            if (!i) return false
            let [u, v] = r.p[i - 1],
              dx = x - u,
              dz = z - v,
              t = Math.min(1, Math.max(0, ((q[0] - u) * dx + (q[1] - v) * dz) / (dx * dx + dz * dz || 1)))
            return Math.hypot(q[0] - u - dx * t, q[1] - v - dz * t) < r.width * 0.5 + 3.4
          }),
      )
      if (inRoad) continue
      flat(m, q, a, 5.7, 4.6, 0.102, 'a09f98', T.stone)
      flat(m, q, a, 3.86, 3.1, 0.105, 'b8b8b2', T.stone)
    }
}
function rails(m, w) {
  for (let p of w.rail) {
    let l = path(p)
    for (let { p, a, len } of l.segs) {
      const center = off(p, a, len / 2, 0)
      m.box(center, len, 3.47, -0.38, 0.15, '75716a', a, T.road, false)
      for (let z of [-0.718, 0.718])
        m.box(off(center, a, 0, z), len, 0.095, 0.15, 0.33, '595a58', a, T.metal, false)
      for (let z of [-1.58, 1.58])
        m.box(off(center, a, 0, z), len, 0.155, -1.34, -0.38, '616669', a, T.wall, false)
    }
    for (let x = 0.6; x < l.length; x += 1.7) {
      let [q, a] = l.at(x)
      flat(m, q, a, 0.25, 2.58, 0.168, '5f5149', T.bark)
    }
  }
}
function skyline(m, world) {
  for (let [r, h] of world.context) {
    m.solid([r], -0.12, h, 'bdbdb2', 'bcbcb4', T.cloud, T.cloud)
    if (h >= 11) {
      for (let e of edges([r])) {
        if (e.len < 8) continue
        for (let y = 2.1; y < h - 1.62; y += 3.66)
          m.panel(e.point(e.len * 0.5, 0.12), e.a, e.len * 0.9, y, y + 1.4, '939fa0', T.cloud)
      }
    }
  }
}
function lamp(m, p, a) {
  m.pillar(p, 0.105, 0.02, 5.96, '515d5b', 6, T.metal)
  m.pillar(p, 0.193, 0.04, 0.67, '515c5a', 6, T.metal)
  m.rod(at(p, 5.74), at(off(p, a, 0, 1.52), 6.18), 0.078, 0.06, '68726f', 5, T.metal)
  let head = off(p, a, 0, 1.51)
  m.box(head, 0.36, 0.97, 6.12, 6.29, '4b5454', a, T.metal)
  m.box(head, 0.32, 0.85, 6.06, 6.125, 'ffe9b6', a, T.lamp)
}
function furniture(m, p, a, k) {
  let v = (x, z) => off(p, a, x, z),
    box = (x, z, w, d, b, h, c, t = T.metal) => m.box(v(x, z), w, d, b, h, c, a, t)
  if (k === 'bench') {
    for (let j of [-0.72, 0.72]) {
      box(j, 0, 0.085, 0.54, 0.055, 0.5, '565a55')
      box(j, -0.215, 0.095, 0.096, 0.24, 0.99, '5d5e52')
    }
    for (let i = 0; i < 4; i++) box(0, -0.11 + i * 0.127, 1.99, 0.108, 0.469, 0.545, 'a0714d', T.bark)
    for (let i = 0; i < 3; i++)
      box(0, -0.218, 1.98, 0.077, 0.6 + i * 0.14, 0.718 + i * 0.14, '9a6844', T.bark)
  } else if (k === 'bin') {
    box(0, 0, 0.93, 0.5, 0.06, 0.96, '464d48')
    box(0, 0, 1, 0.54, 0.985, 1.09, '696f69')
    for (let j of [-1, 1]) {
      box(j * 0.217, 0.25, 0.37, 0.032, 0.19, 0.74, j === 1 ? '537383' : '5e786d')
      box(j * 0.217, 0.26, 0.33, 0.035, 0.79, 0.91, '313834')
    }
  } else if (k === 'sign') {
    m.pillar(p, 0.065, 0.01, 2.64, '474f50', 7, T.metal)
    for (let j of [0, 1, 2]) {
      let h = 2.1 + j * 0.22
      box(j === 0 ? -0.36 : 0.38, 0, 1.12, 0.078, h, h + 0.19, j === 2 ? '923e3c' : '445b59')
      for (let f of [-1, 1])
        box(j === 0 ? -0.53 : 0.57, f * 0.046, 0.39, 0.014, h + 0.085, h + 0.116, 'dce3df')
    }
  }
}
function bike(m, p, a, i) {
  let q = (x, y, z = 0) => at(off(p, a, x, z), y)
  const col = ['5b868b', 'fcbe36', '6186aa', '89847c'][i % 4]
  for (let x of [-0.535, 0.535]) {
    let last = q(x + 0.298, 0.43)
    for (let t = 1; t <= 12; t++) {
      let end = q(x + Math.cos((t * TAU) / 12) * 0.298, 0.43 + Math.sin((t * TAU) / 12) * 0.298)
      m.rod(last, end, 0.027, 0.027, '3c4140', 4, T.bark)
      last = end
    }
  }
  for (let [x, y, u, v] of [
    [-0.535, 0.43, 0.02, 0.37],
    [0.02, 0.37, 0.34, 0.86],
    [-0.535, 0.43, -0.13, 0.82],
    [-0.13, 0.82, 0.34, 0.86],
    [-0.15, 0.96, 0.02, 0.37],
    [0.535, 0.43, 0.3, 1.08],
  ]) {
    m.rod(q(x, y), q(u, v), 0.031, 0.031, col, 5)
  }
  m.rod(q(0.3, 1.08, -0.26), q(0.3, 1.08, 0.26), 0.029, 0.029, '424949', 5)
  m.box(off(p, a, -0.16, 0), 0.287, 0.212, 0.935, 1, '473e39', a, T.bark)
}
export async function makeTerrain(world, s, veg) {
  const list = []
  async function put(key, m, shadow, near = false) {
    let desc = await exportBatch(m, 'public/models/site/' + key + '.glb', key)
    if (desc) list.push({ ...desc, key, shadow, near })
  }
  const base = new Batch(),
    banks = new Batch()
  layout(base, banks, world, s)
  await put('campus-ground', base, false)
  await put('river-banks', banks, true)
  const city = new Batch()
  skyline(city, world)
  await put('neighbourhood', city, true)
  const garden = new Batch()
  gardens(garden, world, veg, s)
  await put('gardens', garden, true)
  const paint = new Batch()
  roadDetail(paint, world)
  await put('markings', paint, false)
  if (!s.railCuts.length) {
    const track = new Batch()
    rails(track, world)
    await put('rail', track, true)
  }
  const lamps = new Batch()
  for (let [x, z, a] of veg.lamps) lamp(lamps, [x, z], a)
  await put('lamps', lamps, true)
  let tiles = new Map()
  function tile(p) {
    let i = Math.floor((p[0] + 800) / 415) + 4 * Math.floor((p[1] + 800) / 415)
    if (!tiles.has(i)) tiles.set(i, new Batch())
    return tiles.get(i)
  }
  for (let [k, x, z, a] of veg.props) furniture(tile([x, z]), [x, z], a, k)
  // Short racks on selected paved aprons near the library, classrooms, student and living areas.
  const seed = random(51)
  for (let [x, z, a, n] of [
    [-115, 221, -0.32, 9],
    [-374, 190, 0, 12],
    [-346, -180, 0.03, 10],
    [14, 92, -0.32, 11],
    [155, -143, -0.33, 9],
    [-197, -483, -0.28, 8],
    [87, 211, -0.27, 9],
    [282, -320, 0.02, 7],
    [100, -317, 0, 9],
  ]) {
    let m = tile([x, z])
    for (let i = 0; i < n; i++)
      bike(m, off([x, z], a, (i - n * 0.5) * 0.85, seed() * 0.52), a + 1.22 + seed() * 0.23, i)
  }
  for (let [i, m] of tiles) await put('amenities-' + i, m, true, true)
  return list
}
