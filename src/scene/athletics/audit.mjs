/**
 * Reproducible, offline sports geometry check. Run from the repository root:
 *   node src/scene/athletics/audit.mjs
 * This is a Node-only entry point. It is not imported into the web application.
 */
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { strict as assert } from 'node:assert'

const bundle = await build({
  stdin: {
    contents: `export * from './src/scene/athletics/index.ts'
      export {Venue} from './src/scene/athletics/venue.ts'
      export {Spatial} from './src/spatial.ts'
      export {segment,distance,bounds} from './src/data.ts'`,
    loader: 'ts',
    resolveDir: process.cwd(),
  },
  banner: { js: 'const matchMedia=()=>({matches:false})' },
  define: { 'import.meta.env.BASE_URL': '"./"' },
  write: false,
  platform: 'node',
  bundle: true,
  format: 'esm',
})
const { Venue, Spatial, bounds, segment, distance, buildAthletics, sportsBarrierRecords } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))
const data = read('campus'),
  navigation = read('navigation')
const records = sportsBarrierRecords(data.fields),
  spatial = new Spatial(data)
const stand = data.buildings.find(b => b.profile === 'stand'),
  gym = data.buildings.find(b => b.profile === 'gym')
for (const o of records) spatial.add([o.polygon], 3.2)
const meters = x => Math.round(x * 1000) / 1000
const bbox = (a, b, pad = 0) => ({
  xmin: Math.min(a[0], b[0]) - pad,
  xmax: Math.max(a[0], b[0]) + pad,
  zmin: Math.min(a[1], b[1]) - pad,
  zmax: Math.max(a[1], b[1]) + pad,
})
const overlap = (a, b, pad) =>
  a.xmax + pad > b.xmin && a.xmin - pad < b.xmax && a.zmax + pad > b.zmin && a.zmin - pad < b.zmax
const det = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const sep = (p, q, a, b) => {
  if (det(p, q, a) * det(p, q, b) < 0 && det(a, b, p) * det(a, b, q) < 0) return 0
  return Math.min(segment(p, a, b).d, segment(q, a, b).d, segment(a, p, q).d, segment(b, p, q).d)
}
const nav = navigation.edges.map(([i, j]) => {
  const a = navigation.nodes[i],
    b = navigation.nodes[j]
  return { a, b, box: bbox(a, b), w: 0 }
})
const roads = data.roads.flatMap(r =>
  r.p.slice(1).map((b, i) => {
    const a = r.p[i],
      w = r.width * 0.5
    return { a, b, w, box: bbox(a, b, w) }
  }),
)
function clearance(ring, edges) {
  let d = Infinity
  const box = bounds(ring)
  for (const { a, b, w, box: other } of edges) {
    if (!overlap(box, other, Math.min(30, d))) continue
    for (let j = 0; j < ring.length; j++)
      d = Math.min(d, sep(a, b, ring[j], ring[(j + 1) % ring.length]) - w)
  }
  return d
}

const results = []
let intercepted = 0,
  trials = 0
for (const f of data.fields) {
  const venue = new Venue(f, null, null),
    barriers = records.filter(o => o.field === f.id)
  let edge = Infinity,
    curb = Infinity
  for (const item of barriers) {
    const { polygon: r } = item
    edge = Math.min(edge, clearance(r, nav))
    curb = Math.min(curb, clearance(r, roads))
    const center = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2]
    assert(spatial.at(center), f.name + ' 漏检实体中心 ' + item.kind)
    // Move quickly through each unobstructed side of a panel. Spatial.step uses the
    // same swept substeps and wall sliding logic as the first-person camera.
    const L = distance(r[0], r[1])
    if (L < 2.2) continue
    const nx = (r[1][1] - r[0][1]) / L,
      nz = (r[0][0] - r[1][0]) / L
    for (const d of [-1, 1]) {
      const start = [center[0] + nx * d * 0.95, center[1] + nz * d * 0.95]
      if (!spatial.legal(start)) continue
      trials++
      const done = spatial.step(start, [-nx * d * 1.9, -nz * d * 1.9])
      if (((done[0] - center[0]) * nx + (done[1] - center[1]) * nz) * d > 0.1) intercepted++
      else assert.fail(f.name + ' 跨过实体 ' + item.kind)
    }
  }
  assert(edge > 0.34, f.name + ' 步行净距不足 ' + edge)
  assert(curb > 0, f.name + ' 侵入道路边缘 ' + curb)
  assert(spatial.legal(f.access), f.name + ' 路网落脚点受阻')
  const goals = []
  if (f.profile === 'stadium') {
    const r = venue.east ? 36.25 : 34.8,
      lane = venue.east ? 1.17 : 1.1
    goals.push([0, 0])
    for (let j = 0; j < 8; j++) goals.push([r + (j + 0.5) * lane, 0])
  } else if (f.profile === 'basketball') {
    const cols = venue.east ? 3 : 4,
      rows = venue.east ? 3 : 2
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++)
        goals.push([
          ((i + 0.5) / cols - 0.5) * (venue.east ? 56.1 : 75.2),
          ((j + 0.5) / rows - 0.5) * (venue.east ? 96.88 : 71) + (venue.east ? 0.44 : 0),
        ])
  } else if (f.profile === 'tennis') {
    if (venue.east) {
      for (const x of [-21.5, -3.25, 14.77]) goals.push([x, -17.3])
      for (const x of [-3.25, 14.77]) goals.push([x, 20.23])
    } else for (const x of [-18.1, 0, 18.1]) goals.push([x, -20.6], [x, 16.1])
  } else if (f.profile === 'volleyball') {
    if (venue.east) goals.push([-19, 2], [0, 2], [19, 2])
    else goals.push([-9.45, -8.1], [13.12, -8.1], [-13.64, 29], [1.29, 29])
  }
  // A half-metre grid starts exactly at the graph arrival point. Every explored
  // neighbour must be legal and reachable by the application's own step function.
  const box = bounds([...venue.shell, venue.access]),
    margin = 2.0
  const [x0, z0] = venue.access
  const key = (x, z) => x * 4096 + z
  const seen = new Set([0]),
    queue = [[0, 0]]
  const targets = new Set(goals.map(([x, z]) => key(Math.round((x - x0) * 2), Math.round((z - z0) * 2))))
  const need = targets.size
  for (let k = 0; k < queue.length && targets.size; k++) {
    const [i, j] = queue[k]
    const a = venue.world(x0 + i / 2, z0 + j / 2)
    targets.delete(key(i, j))
    for (const [m, n] of [
      [i - 1, j],
      [i + 1, j],
      [i, j - 1],
      [i, j + 1],
    ]) {
      const u = key(m, n)
      if (seen.has(u)) continue
      const x = x0 + m / 2,
        z = z0 + n / 2
      if (x < box.xmin - margin || x > box.xmax + margin || z < box.zmin - margin || z > box.zmax + margin)
        continue
      const c = venue.world(x, z)
      if (!spatial.legal(c)) {
        seen.add(u)
        continue
      }
      if (distance(c, spatial.step(a, [c[0] - a[0], c[1] - a[1]])) > 0.005) continue
      seen.add(u)
      queue.push([m, n])
    }
  }
  assert.equal(targets.size, 0, f.name + ' 有球场或跑道不可达')
  results.push({
    name: f.name,
    objects: barriers.length,
    graphM: meters(edge),
    roadM: meters(curb),
    reachable: need,
  })
}
for (const p of [gym, stand]) {
  assert(spatial.legal(p.access), p.name + ' 入口受阻')
  assert(spatial.at(p.center), p.name + ' 中心碰撞缺失')
}
assert(trials > 0)
console.table(results)
console.log(
  JSON.stringify({
    barriers: records.length,
    navEdges: nav.length,
    roadSegments: roads.length,
    reachable: results.reduce((t, row) => t + row.reachable, 0),
    intercepted,
    trials,
  }),
)
for (const lod of [0, 1]) {
  const g = buildAthletics(data.fields, stand, gym, lod)
  let triangles = 0
  for (const obj of g.children) {
    assert(obj.isMesh && obj.material.isMeshStandardMaterial)
    for (const attr of Object.values(obj.geometry.attributes))
      assert(!attr.array.some(x => !Number.isFinite(x)))
    triangles += obj.geometry.index.count / 3
    obj.geometry.dispose()
    obj.material.map?.dispose()
    obj.material.dispose()
  }
  assert(g.children.length <= (lod ? 30 : 10))
  assert(triangles <= (lod ? 300000 : 60000))
  console.log('Node geometry', JSON.stringify({ lod, batches: g.children.length, triangles }))
}
