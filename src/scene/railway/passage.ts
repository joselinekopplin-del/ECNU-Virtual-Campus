import * as T from 'three'
import { Bridge, Fabric, type Surface } from '../bridges/fabric'
import type { XYZ } from '../bridges/alignment'
import { LOW_Y, PORTAL, SOFFIT, type Passage } from './plan'

function stations(p: Passage, near: boolean) {
  const s = p.centerS,
    a = s - PORTAL,
    c = s + PORTAL
  const cuts = [
    0,
    0.084 * a,
    0.916 * a,
    a,
    c,
    c + (p.length - c) * 0.084,
    c + (p.length - c) * 0.916,
    p.length,
    ...p.axis.lengths,
  ]
  const xs = [...new Set(cuts)].sort((a, b) => a - b)
  const result = [0]
  for (let i = 1; i < xs.length; ++i) {
    const [a, c] = [xs[i - 1], xs[i]]
    const curved =
      a < 0.086 * (s - PORTAL) ||
      c > p.length - 1.5 ||
      Math.min(Math.abs(a - s), Math.abs(c - s)) <= PORTAL + 0.004
    const n = Math.ceil((c - a) / (curved ? (near ? 0.192 : 0.41) : 4))
    for (let k = 1; k <= n; k++) result.push(a + ((c - a) * k) / n)
  }
  return result
}

function floor(b: Bridge, p: Passage, xs: number[]) {
  const W = p.half,
    shoulder = p.west ? 0.82 : 1.36
  const left = p.west ? 0x988d7b : 0x757678
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1],
      c = xs[i],
      ya = p.height(a),
      yc = p.height(c)
    const start = i === 1,
      end = i === xs.length - 1
    const sheet = (l: number, r: number, color: number, mat: Surface, dy = 0) =>
      b.face(mat, color, [
        [a, ya + dy, l],
        [a, ya + dy, r],
        [c, yc + dy, r],
        [c, yc + dy, l],
      ])
    b.prism(
      a,
      c,
      -W - 0.15,
      W + 0.15,
      ya - 0.233,
      yc - 0.233,
      ya,
      yc,
      0x817b70,
      'concrete',
      (start ? 1 : 0) + (end ? 2 : 0),
      false,
    )
    sheet(-W + shoulder, W - shoulder, left, p.west ? 'paving' : 'asphalt')
    for (const side of [-1, 1]) {
      const u = side * (W - shoulder * 0.5)
      sheet(u - shoulder * 0.5 - 0.02, u + shoulder * 0.5 + 0.02, 0xb9b7aa, 'paving', 0.009)
      const stripe = side * (W - shoulder - 0.116)
      sheet(stripe - 0.041, stripe + 0.041, 0xdfdfd6, 'paint', 0.012)
      if (b.detail) {
        const edge = side * (W - 0.123)
        sheet(edge - 0.061, edge + 0.061, 0x777d73, 'paint', 0.018)
      }
    }
  }
  if (!p.west) {
    const count = Math.max(1, Math.round(p.length / 4.65))
    for (let i = 0; i < count; i++) {
      const center = (p.length * (i + 0.5)) / count
      const cuts = [center - 0.96, ...xs.filter(s => Math.abs(s - center) < 0.96), center + 0.96]
      for (let j = 1; j < cuts.length; j++) {
        const a = cuts[j - 1],
          c = cuts[j],
          y0 = p.height(a) + 0.016,
          y1 = p.height(c) + 0.016
        b.face('paint', 0xe5dbab, [
          [a, y0, -0.058],
          [a, y0, 0.058],
          [c, y1, 0.058],
          [c, y1, -0.058],
        ])
      }
    }
  }
  if (!b.detail) return
  // Two transverse drainage channels lie flush on the flat part of the subway.
  for (const direction of [-1, 1]) {
    const x = p.centerS + direction * (PORTAL - 0.39)
    b.box(x - 0.079, x + 0.079, -W + 0.15, W - 0.15, LOW_Y - 0.023, LOW_Y + 0.014, 0x525953, 'metal')
    for (let v = -W + 0.26; v < W - 0.18; v += 0.185)
      b.box(x - 0.075, x + 0.075, v - 0.011, v + 0.011, LOW_Y + 0.012, LOW_Y + 0.018, 0x86918e, 'metal')
  }
  if (p.west)
    for (let q = 1.2; q < p.length - 1.3; q += 0.48) {
      if (Math.abs(q - p.centerS) < PORTAL + 0.41) continue
      const a = q - 0.017,
        c = q + 0.017,
        y0 = p.height(a) + 0.007,
        y1 = p.height(c) + 0.007
      b.face('paint', 0x7c7060, [
        [a, y0, -W + 1.03],
        [a, y0, W - 1.03],
        [c, y1, W - 1.03],
        [c, y1, -W + 1.03],
      ])
    }
}

function edges(b: Bridge, p: Passage, xs: number[]) {
  const W = p.half
  for (const sign of [-1, 1]) {
    const z = sign * (W + 0.139)
    const lip = sign * (W - 0.022)
    for (let i = 1; i < xs.length; ++i) {
      const a = xs[i - 1],
        c = xs[i],
        y0 = p.height(a),
        y1 = p.height(c)
      // Closed concrete trench. Wall seats on the structural floor, cap overhangs the cut.
      const caps = (i === 1 ? 1 : 0) + (i === xs.length - 1 ? 2 : 0)
      b.prism(a, c, z - 0.159, z + 0.159, y0 - 0.231, y1 - 0.231, 0.129, 0.129, 0xbdbcb2, 'concrete', caps)
      const atPortal = Math.abs((a + c) * 0.5 - p.centerS) <= PORTAL
      if (atPortal)
        b.prism(
          a,
          c,
          z - 0.159,
          z + 0.159,
          0.123,
          0.123,
          SOFFIT + 0.161,
          SOFFIT + 0.161,
          0xaaa99f,
          'concrete',
          (Math.abs(a - p.centerS + PORTAL) < 0.01 ? 1 : 0) +
            (Math.abs(c - p.centerS - PORTAL) < 0.01 ? 2 : 0),
        )
      if (b.detail) {
        b.prism(a, c, lip - 0.019, lip + 0.019, y0, y1, y0 + 0.162, y1 + 0.162, 0x81857c, 'concrete', caps)
        if (Math.max(y0, y1) < -0.781 || atPortal) {
          b.prism(
            a,
            c,
            lip - 0.009,
            lip + 0.009,
            y0 + 0.575,
            y1 + 0.575,
            y0 + 0.679,
            y1 + 0.679,
            0x858876,
            'concrete',
            caps,
          )
        }
      }
    }
    for (const [a, c] of [
      [0.027, p.centerS - PORTAL],
      [p.centerS + PORTAL, p.length - 0.027],
    ]) {
      const segments = p.axis.cuts(a, c, 100)
      for (let i = 1; i < segments.length; ++i) {
        const u = segments[i - 1],
          v = segments[i]
        b.box(u, v, z - 0.205, z + 0.205, 0.124, 0.254, 0xb0afa1)
        for (const y of [0.574, 1.135]) b.box(u, v, z - 0.059, z + 0.059, y, y + 0.078, 0x7e8685, 'metal')
      }
      const n = Math.ceil((c - a) / 1.74)
      for (let i = 0; i <= n; ++i) {
        const station = a + ((c - a) * i) / n
        b.box(station - 0.05, station + 0.05, z - 0.048, z + 0.048, 0.241, 1.19, 0x697370, 'metal')
      }
    }
    for (const e of [-1, 1]) {
      const s = p.centerS + e * 3.388
      b.box(s - 0.244, s + 0.244, z - 0.257, z + 0.257, LOW_Y, SOFFIT + 0.553, 0xa6a596)
      b.box(s - 0.272, s + 0.272, z - 0.285, z + 0.285, SOFFIT + 0.46, SOFFIT + 0.621, 0xc2c2b8)
      if (b.detail) {
        const face = s + 0.247 * e
        for (let j = 0; j < 6; j++) {
          const y = LOW_Y + 0.32 + j * 0.214
          b.box(
            face - 0.009,
            face + 0.009,
            z - 0.219,
            z + 0.219,
            y,
            y + 0.212,
            j % 2 ? 0xe1bf5f : 0x353a36,
            'paint',
          )
        }
      }
    }
  }
  // Portal headers and recessed luminaires, leaving 4.54 m in the central bore.
  // A separate soffit follows the approach axis so that the slight skew of the
  // eastern rail girder cannot expose a slit of sky next to the entrance beam.
  b.box(p.centerS - 3.46, p.centerS + 3.46, -W - 0.117, W + 0.117, SOFFIT + 0.042, SOFFIT + 0.115, 0x9e9d91)
  for (const e of [-1, 1]) {
    const x = p.centerS + 3.368 * e
    b.box(x - 0.219, x + 0.219, -W - 0.25, W + 0.25, SOFFIT, SOFFIT + 0.547, 0xbab8ae)
    if (b.detail) b.box(x - 0.237, x + 0.237, -W - 0.28, W + 0.28, SOFFIT + 0.425, SOFFIT + 0.528, 0x9d9f97)
    for (const z of [-W * 0.59, W * 0.59]) {
      const st = p.centerS + e * 1.568
      b.box(st - 0.628, st + 0.628, z - 0.131, z + 0.131, SOFFIT - 0.039, SOFFIT + 0.124, 0x6c746f, 'metal')
      b.box(st - 0.588, st + 0.588, z - 0.106, z + 0.106, SOFFIT - 0.064, SOFFIT - 0.037, 0xfff2ca, 'lamp')
    }
  }
}

/** Arched translucent covers over the two ramps on Xuelin Road. */
function canopy(b: Bridge, p: Passage) {
  const rim = p.half + 0.144
  const positions: number[] = [],
    index: number[] = []
  const panels = b.detail ? 20 : 10
  function crown(s: number, f: number, dy = 0): XYZ {
    const lateral = (f - 0.5) * 2
    return [s, p.height(s) + 4.638 + (1 - lateral * lateral) * 0.934 + dy, lateral * rim]
  }
  for (const [start, end] of [
    [0.42, p.centerS - 4.21],
    [p.centerS + 4.21, p.length - 0.39],
  ]) {
    const bays = Math.ceil((end - start) / (b.detail ? 1.728 : 3.24))
    for (let i = 0; i <= bays; ++i) {
      const s = start + (i * (end - start)) / bays,
        y = p.height(s) + 4.638
      for (const sign of [-1, 1]) {
        const z = sign * rim
        b.box(s - 0.063, s + 0.063, z - 0.065, z + 0.065, 0.226, y + 0.094, 0xb4bcb9, 'metal')
      }
      for (let j = 0; j < panels; j++) {
        const f0 = j / panels,
          f1 = (j + 1) / panels
        const a = crown(s, f0),
          c = crown(s, f1)
        b.face('metal', 0xa4aca8, [
          [s - 0.051, a[1] + 0.04, a[2]],
          [s - 0.051, c[1] + 0.04, c[2]],
          [s + 0.051, c[1] + 0.04, c[2]],
          [s + 0.051, a[1] + 0.04, a[2]],
        ])
        b.face('metal', 0x8e9996, [
          [s - 0.051, a[1] - 0.065, a[2]],
          [s + 0.051, a[1] - 0.065, a[2]],
          [s + 0.051, c[1] - 0.065, c[2]],
          [s - 0.051, c[1] - 0.065, c[2]],
        ])
        for (const side of [-1, 1]) {
          const u = s + side * 0.051
          const q: XYZ[] = [
            [u, a[1] - 0.065, a[2]],
            [u, a[1] + 0.04, a[2]],
            [u, c[1] + 0.04, c[2]],
            [u, c[1] - 0.065, c[2]],
          ]
          b.face('metal', 0xc2c8bc, side > 0 ? q : q.reverse())
        }
      }
      if (!i) continue
      const before = start + ((i - 1) * (end - start)) / bays
      const root = positions.length / 3
      for (let j = 0; j <= panels; j++) {
        const f = j / panels
        positions.push(...p.axis.toWorld(crown(before, f)), ...p.axis.toWorld(crown(s, f)))
        if (!j) continue
        const a = root + j * 2
        index.push(a - 2, a, a + 1, a - 2, a + 1, a - 1)
      }
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const a = crown(before, f),
          c = crown(s, f)
        b.prism(
          before,
          s,
          a[2] - 0.034,
          a[2] + 0.034,
          a[1] - 0.059,
          c[1] - 0.059,
          a[1] + 0.03,
          c[1] + 0.03,
          0x7c8985,
          'metal',
          0,
        )
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const m = new T.MeshStandardMaterial({
    name: '学林路 · 透光棚面',
    color: 0x799f97,
    roughness: 0.31,
    metalness: 0.06,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.49,
    depthWrite: false,
  })
  m.forceSinglePass = true
  const mesh = new T.Mesh(g, m)
  mesh.name = '学林路 · 弧面雨棚'
  return mesh
}

export function* buildPassage(fabric: Fabric, p: Passage) {
  const b = new Bridge(fabric, p.axis)
  const xs = stations(p, fabric.near)
  floor(b, p, xs)
  yield
  edges(b, p, xs)
  yield
  return p.west ? canopy(b, p) : undefined
}
