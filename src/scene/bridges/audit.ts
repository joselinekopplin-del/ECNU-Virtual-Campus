/** Optional developer audit. This entry is never imported by the web application. */
import * as T from 'three'
import { alignment, type Deck, type XZ } from './alignment'
import { bankWorld, WAVE_ID } from './waterfront-plan'
import {
  bridgeObstacles,
  buildBridges,
  buildBridgesAsync,
  deckHeight,
  waterfrontHeight,
  waterfrontObstacles,
} from './index'

type Graph = { nodes: XZ[]; edges: [number, number][] }
const requireThat = (ok: boolean, message: string) => {
  if (!ok) throw new Error(message)
}
const distance = (a: XZ, b: XZ) => Math.hypot(b[0] - a[0], b[1] - a[1])
function pointToLine(p: XZ, a: XZ, b: XZ) {
  const u = b[0] - a[0],
    v = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1)))
  return Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v)
}
function inside(p: XZ, poly: XZ[]): boolean {
  let hit = false
  for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
    const [u, v] = poly[i],
      [s, t] = poly[k]
    if (p[1] < v !== p[1] < t && p[0] < u + ((s - u) * (p[1] - v)) / (t - v)) hit = !hit
  }
  return hit
}
function sign(a: XZ, b: XZ, p: XZ) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}
function clearance(graph: Graph, rings: XZ[][]) {
  let min = Infinity
  for (const poly of rings) {
    const x = poly.map(p => p[0]),
      z = poly.map(p => p[1])
    const x0 = Math.min(...x),
      x1 = Math.max(...x),
      z0 = Math.min(...z),
      z1 = Math.max(...z)
    for (const [i, j] of graph.edges) {
      const a = graph.nodes[i],
        b = graph.nodes[j]
      if (
        Math.min(a[0], b[0]) > x1 + min ||
        Math.max(a[0], b[0]) < x0 - min ||
        Math.min(a[1], b[1]) > z1 + min ||
        Math.max(a[1], b[1]) < z0 - min
      )
        continue
      if (inside(a, poly) || inside(b, poly)) return 0
      for (let k = 0; k < poly.length; k++) {
        const c = poly[k],
          d = poly[(k + 1) % poly.length]
        if (sign(a, b, c) * sign(a, b, d) < 0 && sign(c, d, a) * sign(c, d, b) < 0) return 0
        min = Math.min(
          min,
          pointToLine(a, c, d),
          pointToLine(b, c, d),
          pointToLine(c, a, b),
          pointToLine(d, a, b),
        )
      }
    }
  }
  return min
}

function compareGeometry(a: T.Group, b: T.Group) {
  let bytes = 0,
    triangles = 0
  const p = new T.Vector3(),
    q = new T.Vector3(),
    r = new T.Vector3()
  requireThat(a.children.length === b.children.length, 'LOD batch count differs between builders')
  for (const [index, item] of a.children.entries()) {
    const g = (item as T.Mesh).geometry,
      h = (b.children[index] as T.Mesh).geometry
    requireThat(!!g.index && !!h.index, 'Missing index buffer')
    for (const key of ['position', 'normal', 'color', 'uv', 'index']) {
      const left = key === 'index' ? g.index!.array : g.getAttribute(key).array
      const right = key === 'index' ? h.index!.array : h.getAttribute(key).array
      bytes += left.byteLength
      requireThat(left.length === right.length, 'Array lengths differ: ' + key)
      for (let i = 0; i < left.length; ++i) {
        if (left[i] !== right[i] || !Number.isFinite(left[i]))
          throw new Error('Invalid or inconsistent ' + key)
      }
    }
    const attr = g.getAttribute('position'),
      indices = g.index!.array
    for (let k = 0; k < indices.length; k += 3) {
      p.fromBufferAttribute(attr, indices[k])
      q.fromBufferAttribute(attr, indices[k + 1]).sub(p)
      r.fromBufferAttribute(attr, indices[k + 2]).sub(p)
      requireThat(q.cross(r).lengthSq() >= 1e-16, 'Degenerate triangle in ' + item.name)
    }
    triangles += indices.length / 3
  }
  return { batches: a.children.length, triangles, geometryBytes: bytes }
}

function deckRays(decks: Deck[], lod: 0 | 1) {
  const ray = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0)
  let count = 0,
    max = 0,
    squared = 0
  const pair = ['w130799674', 'w1346830572']
  for (const d of decks) {
    const { length, pts, lengths } = alignment(d)
    const mesh = buildBridges(pair.includes(d.id) ? decks.filter(q => pair.includes(q.id)) : [d], lod)
    mesh.updateMatrixWorld(true)
    requireThat(deckHeight(d, 0) === 0.085 && deckHeight(d, 1) === 0.085, 'Endpoint ' + d.id)
    const n = d.style === 'stone' ? 249 : 53
    let rises = 0,
      falls = 0,
      prev = 0.085
    for (let i = 0; i < n; ++i) {
      const progress = (i + 0.37) / n,
        s = length * progress
      let k = 0
      while (k + 2 < pts.length && s > lengths[k + 1]) k++
      const a = pts[k],
        b = pts[k + 1],
        l = distance(a, b)
      const dx = (b[0] - a[0]) / l,
        dz = (b[1] - a[1]) / l
      const y = deckHeight(d, progress)
      if (y > prev) rises++
      if (y < prev) falls++
      prev = y
      for (const side of [0, -0.22, 0.22]) {
        ray.set(
          new T.Vector3(
            a[0] + (s - lengths[k]) * dx - side * dz,
            8,
            a[1] + (s - lengths[k]) * dz + side * dx,
          ),
          down,
        )
        const hit = ray.intersectObject(mesh, true)[0]
        if (!hit) throw new Error('Missing bridge surface: ' + d.id)
        const delta = Math.abs(hit.point.y - y)
        requireThat(delta < 0.04, 'Step/surface mismatch: ' + d.id)
        max = Math.max(max, delta)
        squared += delta * delta
        count++
      }
    }
    if (d.style === 'stone') requireThat(rises === 12 && falls === 12, 'Shangyi step count')
  }
  return { samples: count, maxDifferenceM: max, rmsM: Math.sqrt(squared / count) }
}

function bankRays(decks: Deck[], lod: 0 | 1) {
  const mesh = buildBridges(
    decks.filter(d => d.id === WAVE_ID),
    lod,
  )
  mesh.updateMatrixWorld(true)
  const rails = waterfrontObstacles()
  const ray = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0)
  let count = 0,
    red = 0,
    max = 0
  const check = (s: number, v: number, path = false) => {
    const pt = bankWorld([s, v]),
      y = waterfrontHeight(pt)
    if (y == null) return
    if (rails.some(r => inside(pt, r))) {
      requireThat(!path, 'Trail blocked on the platform')
      return
    }
    ray.set(new T.Vector3(pt[0], y + (path ? 2.09 : 0.23), pt[1]), down)
    const hit = ray.intersectObject(mesh, true)[0]
    if (!hit) throw new Error('Missing waterfront surface')
    const delta = Math.abs(hit.point.y - y)
    requireThat(delta < 0.035, 'Waterfront elevation or headroom mismatch')
    if (path) red++
    count++
    max = Math.max(max, delta)
  }
  for (let s = 18.04; s < 74; s += 0.555) for (let v = -8.07; v < 6; v += 0.411) check(s, v)
  for (let s = 145.18; s < 177; s += 0.51) for (let v = -34.16; v < 10; v += 0.533) check(s, v)
  for (let s = 18.11; s < 74; s += 0.21) for (const v of [0.402, 1.65, 2.898]) check(s, v, true)
  return { samples: count, headroomSamples: red, maxDifferenceM: max }
}

export async function auditBridges({ decks }: { decks: Deck[] }, graph: Graph) {
  const rails = bridgeObstacles(decks),
    banks = waterfrontObstacles()
  const separation = clearance(graph, rails.concat(banks))
  requireThat(separation > 0.5, 'Obstacle inside navigation clearance')
  const detail = []
  for (const lod of [0, 1] as const) {
    const geometry = compareGeometry(buildBridges(decks, lod), await buildBridgesAsync(decks, lod))
    requireThat(
      geometry.batches <= (lod ? 24 : 12) && geometry.triangles <= (lod ? 250000 : 60000),
      'Bridge mesh budget',
    )
    detail.push({ lod, ...geometry, bridges: deckRays(decks, lod), waterfront: bankRays(decks, lod) })
  }
  return {
    decks: decks.length,
    bridgeObstacles: rails.length,
    bankObstacles: banks.length,
    edges: graph.edges.length,
    minimumClearanceM: separation,
    detail,
  }
}
