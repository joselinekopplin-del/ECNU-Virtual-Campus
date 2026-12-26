/** Optional command-line audit. No import from the production entry point. */
import * as T from 'three'
import type { Point } from '../../data'
import { buildRailway, buildRailwayAsync, railObstacles, underpassHeight, underpassSource } from './index'
import { passages, type Passage } from './plan'

type Graph = { nodes: Point[]; edges: [number, number][]; way: string[] }
type Source = ReturnType<typeof underpassSource>
function check(ok: boolean, why: string) {
  if (!ok) throw new Error(why)
}
export function generateSource(rail: Point[][]): Source {
  return JSON.parse(
    JSON.stringify(underpassSource(rail), (_, n) => (typeof n === 'number' ? +n.toFixed(4) : n)),
  )
}

function distance(p: Point, a: Point, b: Point) {
  const u = b[0] - a[0],
    v = b[1] - a[1]
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1)))
  return Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v)
}
function side(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}
function clearance(graph: Graph, hulls: Point[][]): number {
  let d = Infinity
  for (const polygon of hulls)
    for (const [i, j] of graph.edges) {
      const a = graph.nodes[i],
        b = graph.nodes[j]
      let inside = false
      for (let k = 0; k < polygon.length; ++k) {
        const p = polygon[k],
          q = polygon[(k + 1) % polygon.length]
        if (side(p, q, a) * side(p, q, b) < 0 && side(a, b, p) * side(a, b, q) < 0) return 0
        if (p[1] > a[1] !== q[1] > a[1] && a[0] < p[0] + ((a[1] - p[1]) * (q[0] - p[0])) / (q[1] - p[1]))
          inside = !inside
        d = Math.min(d, distance(p, a, b), distance(q, a, b), distance(a, p, q), distance(b, p, q))
      }
      if (inside) return 0
    }
  return d
}

function compare(a: T.Group, b: T.Group) {
  const u = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3()
  let triangles = 0
  check(a.children.length === b.children.length, 'Batch count changed')
  for (const [i, mesh] of a.children.entries()) {
    const ga = (mesh as T.Mesh).geometry,
      gb = (b.children[i] as T.Mesh).geometry
    const count = mesh instanceof T.InstancedMesh ? mesh.count : 1
    triangles += (count * ga.index!.count) / 3
    const attrs = ['position', 'index']
    if (mesh instanceof T.InstancedMesh) attrs.push('instanceMatrix')
    for (const key of attrs) {
      const get = (g: T.BufferGeometry, m: T.Object3D) =>
        key === 'instanceMatrix'
          ? (m as T.InstancedMesh).instanceMatrix.array
          : key === 'index'
            ? g.index!.array
            : g.getAttribute(key).array
      const x = get(ga, mesh),
        y = get(gb, b.children[i])
      check(x.length === y.length, 'Buffer lengths differ')
      for (let k = 0; k < x.length; ++k)
        if (x[k] !== y[k] || !Number.isFinite(x[k])) throw new Error('Invalid or inconsistent ' + key)
    }
    const p = ga.getAttribute('position'),
      idx = ga.index!.array
    for (let k = 0; k < idx.length; k += 3) {
      u.fromBufferAttribute(p, idx[k])
      v.fromBufferAttribute(p, idx[k + 1]).sub(u)
      w.fromBufferAttribute(p, idx[k + 2]).sub(u)
      check(v.cross(w).lengthSq() > 1e-16, 'Degenerate triangle in ' + mesh.name)
    }
  }
  check(
    a.userData.triangles === triangles && b.userData.triangles === triangles,
    'Incorrect triangle count',
  )
  return { triangles, batches: a.children.length }
}

// Retain the exact original triangles near a passage. Exclude ties above the
// bridge deck and the transparent additive light pass, neither a solid surface.
function solids(group: T.Group, portal: Passage) {
  const box = new T.Box3()
  for (const [x, z] of portal.cut) box.expandByPoint(new T.Vector3(x, 1.4, z))
  box.expandByScalar(6)
  const bounds = new T.Box3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const close: T.Mesh[] = []
  for (const mesh of group.children) {
    if (
      !(mesh instanceof T.Mesh) ||
      mesh instanceof T.InstancedMesh ||
      mesh.material instanceof T.ShaderMaterial
    )
      continue
    const src = mesh.geometry as T.BufferGeometry
    const idx = src.index!.array,
      pos = src.getAttribute('position'),
      indices: number[] = []
    for (let i = 0; i < idx.length; i += 3) {
      a.fromBufferAttribute(pos, idx[i])
      b.fromBufferAttribute(pos, idx[i + 1])
      c.fromBufferAttribute(pos, idx[i + 2])
      bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
      if (box.intersectsBox(bounds)) indices.push(idx[i], idx[i + 1], idx[i + 2])
    }
    if (!indices.length) continue
    const g = new T.BufferGeometry().setAttribute('position', pos).setIndex(indices)
    close.push(new T.Mesh(g, mesh.material))
  }
  return close
}

function profile(group: T.Group, p: Passage) {
  const meshes = solids(group, p),
    ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0),
    up = new T.Vector3(0, 1, 0)
  let minHeight = Infinity,
    maxRise = 0,
    largestDifference = 0,
    samples = 0
  for (let i = 0; i < 160; i++)
    for (const f of [0, 0.28, -0.28, 0.59, -0.59, 0.877, -0.877]) {
      const s = ((i + 0.37) * p.length) / 160
      const q = p.point(s, f * p.half),
        h = underpassHeight(q)
      if (h == null || Math.abs(h - p.height(s)) >= 1e-6) throw new Error('Height query failed ' + p.id)
      const eye = new T.Vector3(q[0], h + 0.69, q[1])
      ray.set(eye, down)
      const floor = ray.intersectObjects(meshes, false)[0]
      check(!!floor, 'Missing pavement ' + p.id)
      largestDifference = Math.max(largestDifference, Math.abs(floor.point.y - h))
      ray.set(eye, up)
      const top = ray.intersectObjects(meshes, false)[0]
      if (Math.abs(s - p.centerS) < 3.3) check(!!top, 'Gap in soffit ' + p.id)
      if (top) minHeight = Math.min(minHeight, top.point.y - floor.point.y)
      if (i) maxRise = Math.max(maxRise, (Math.abs(h - p.height(s - p.length / 160)) * 160) / p.length)
      samples++
    }
  check(largestDifference < 0.031, 'Incorrect floor height ' + p.id)
  check(minHeight > 4.5, 'Insufficient headroom ' + p.id)
  return { id: p.id, samples, minHeight, largestDifference, maxGrade: maxRise }
}

export async function auditRailway(campus: { rail: Point[][] }, graph: Graph, cuts: Source) {
  const rail = campus.rail
  check(JSON.stringify(generateSource(rail)) === JSON.stringify(cuts), 'Regenerate underpasses.json')
  for (const p of passages) check(graph.way.includes(p.id), 'Graph does not contain ' + p.id)
  const walls = railObstacles(rail)
  const nearestEdge = clearance(graph, walls)
  check(nearestEdge > 0.5, 'Rail walls too close to a navigation edge')
  const detail = []
  for (const lod of [0, 1] as const) {
    const model = buildRailway(rail, lod)
    const geometry = compare(model, await buildRailwayAsync(rail, lod))
    detail.push({ lod, ...geometry, passages: passages.map(p => profile(model, p)) })
  }
  return { records: rail.length, walls: walls.length, edges: graph.edges.length, nearestEdge, detail }
}
