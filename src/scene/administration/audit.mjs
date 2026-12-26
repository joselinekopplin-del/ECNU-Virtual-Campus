/** Run from the project root after generating public/data. Reads the current
 * walking graph and tests real collision code. Does not rewrite the snapshot. */
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/scene/administration/index.ts'
    export { parkingSpaces,rotatedBox } from './src/scene/administration/plan.ts'
    export { Spatial } from './src/spatial.ts'
    export { pointIn,segment,distance } from './src/data.ts'`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  banner: { js: 'const matchMedia=()=>({matches:false})' },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  define: { 'import.meta.env.BASE_URL': '"./"' },
})
const {
  parkingSpaces,
  rotatedBox,
  Spatial,
  pointIn,
  segment,
  distance,
  buildAdministration,
  getAdministrationSolids,
  getAdministrationParking,
  getAdministrationParkingObstacles,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const read = k => JSON.parse(readFileSync('public/data/' + k + '.json', 'utf8'))
const campus = read('campus'),
  nav = read('navigation'),
  land = read('landscape')
const app = new Spatial(campus)
if (typeof app.addSite === 'function') app.addSite(land)
const building = campus.buildings.find(b => b.id === 'w288190701')
const body = getAdministrationSolids(building),
  lot = getAdministrationParking(building),
  cars = getAdministrationParkingObstacles(building)
const spaces = parkingSpaces(),
  slots = spaces.map(s => rotatedBox(s.p, 5.2, 2.41, s.yaw))
const metric = d => Number(d.toFixed(3))
function separate(a, b) {
  for (const polygon of [a, b]) {
    for (let i = 0; i < polygon.length; i++) {
      const [x, z] = polygon[i],
        [u, v] = polygon[(i + 1) % polygon.length]
      const axis = ([px, pz]) => px * (v - z) - pz * (u - x)
      const span1 = a.map(axis),
        span2 = b.map(axis)
      if (Math.max(...span1) <= Math.min(...span2) || Math.max(...span2) <= Math.min(...span1)) return true
    }
  }
  return false
}
const det = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
function clearance(polygons, edges) {
  let space = Infinity
  for (const [p, q, w] of edges) {
    if (
      Math.max(p[0], q[0]) < 80 ||
      Math.min(p[0], q[0]) > 240 ||
      Math.max(p[1], q[1]) < 475 ||
      Math.min(p[1], q[1]) > 632
    )
      continue
    for (const poly of polygons) {
      assert(!pointIn(p, poly) && !pointIn(q, poly), 'edge endpoint inside solid')
      for (let j = 0; j < poly.length; j++) {
        const a = poly[j],
          b = poly[(j + 1) % poly.length]
        assert(!(det(a, b, p) * det(a, b, q) < 0 && det(p, q, a) * det(p, q, b) < 0), 'edge crosses solid')
        const d = Math.min(segment(a, p, q).d, segment(b, p, q).d, segment(p, a, b).d, segment(q, a, b).d)
        space = Math.min(space, d - w)
      }
    }
  }
  return space
}
assert.equal(spaces.length, 90)
assert.equal(new Set(spaces.map(s => s.id)).size, 90)
assert.equal(spaces.filter(s => s.accessible).length, 2)
assert.equal(spaces.filter(s => s.model).length, cars.length)
for (let i = 0; i < spaces.length; i++) {
  assert(
    slots[i].every(p => pointIn(p, lot)),
    'stall outside parking area ' + spaces[i].id,
  )
  for (let j = i + 1; j < spaces.length; j++)
    assert(separate(slots[i], slots[j]), 'overlap ' + spaces[i].id + ' and ' + spaces[j].id)
  if (spaces[i].model) assert(app.at(spaces[i].p), 'missing parked vehicle ' + spaces[i].id)
  else assert(app.legal(spaces[i].p), 'empty space blocked ' + spaces[i].id)
}
const laneEdges = campus.roads.flatMap(r => r.p.slice(1).map((q, i) => [r.p[i], q, r.width / 2]))
const walkEdges = nav.edges.map(([a, b]) => [nav.nodes[a], nav.nodes[b], 0])
const laneToBuilding = clearance(body, laneEdges)
const laneToCars = clearance(cars, laneEdges)
const laneToBays = clearance(slots, laneEdges)
const walkToBody = clearance(body, walkEdges)
const walkToCars = clearance(cars, walkEdges)
assert(Math.min(laneToBuilding, laneToBays, laneToCars) > 0)
assert(Math.min(walkToBody, walkToCars) > 0.34)
assert(app.at(building.center), 'no tower collision')
assert(app.legal(building.access), 'arrival is blocked')
function walk(points) {
  let start = points[0]
  assert(app.legal(start), 'blocked initial position')
  for (const to of points.slice(1)) {
    const actual = app.step(start, [to[0] - start[0], to[1] - start[1]])
    assert(distance(to, actual) < 0.03, 'blocked walk ' + start + ' -> ' + to + ' at ' + actual)
    start = actual
  }
  return start
}
const landing = walk([
  building.access,
  [99.11, 556.29],
  [100.4, 542.9],
  [104.4, 539],
  [116, 537.75],
  [121.4, 538.35],
  [122.6, 539.54],
  [130, 539.65],
])
const stopped = app.step(landing, [0, -12])
assert(stopped[1] > 538.3, 'passed front stair')
const side = walk([landing, [146, 539.65], [148, 552]])
assert(app.step(side, [12, 0])[0] < 150.3, 'passed side stair')
const parkingEntry = walk([
  [99.11, 556.29],
  [105.55, 569.45],
  [116.02, 579.73],
  [129.33, 585.96],
  [143.97, 587.44],
  [145.6, 591.3],
])
const arrival = (x, z) => [parkingEntry[0] + x / 2, parkingEntry[1] + z / 2]
const key = (i, j) => i * 4096 + j
const goals = new Map(
  spaces
    .filter(s => !s.model)
    .map(s => [
      key(Math.round((s.p[0] - parkingEntry[0]) * 2), Math.round((s.p[1] - parkingEntry[1]) * 2)),
      s.id,
    ]),
)
const goalCount = goals.size
const queue = [[0, 0]],
  seen = new Set([0])
for (let k = 0; k < queue.length && goals.size; k++) {
  const [i, j] = queue[k],
    p = arrival(i, j)
  goals.delete(key(i, j))
  for (const [x, z] of [
    [i + 1, j],
    [i - 1, j],
    [i, j + 1],
    [i, j - 1],
  ]) {
    const id = key(x, z)
    if (seen.has(id)) continue
    const q = arrival(x, z)
    if (!pointIn(q, lot) && distance(q, parkingEntry) > 2.5) continue
    if (!app.legal(q)) {
      seen.add(id)
      continue
    }
    if (distance(app.step(p, [q[0] - p[0], q[1] - p[1]]), q) > 0.01) continue
    seen.add(id)
    queue.push([x, z])
  }
}
assert.equal(goals.size, 0, 'unreachable empty spaces ' + [...goals.values()])
console.log('Clearances in metres', {
  laneToBuilding: metric(laneToBuilding),
  laneToBays: metric(laneToBays),
  laneToCars: metric(laneToCars),
  walkToBody: metric(walkToBody),
  walkToCars: metric(walkToCars),
})
console.log({
  spaces: spaces.length,
  parked: cars.length,
  accessible: 2,
  reachableEmptySpaces: goalCount,
  approaches: 2,
})
for (const lod of [0, 1]) {
  const g = buildAdministration(building, lod)
  let triangles = 0,
    peak = -Infinity
  for (const obj of g.children) {
    const geo = obj.geometry
    assert(obj.material.isMeshStandardMaterial)
    triangles += geo.index.count / 3
    peak = Math.max(peak, geo.boundingBox.max.y)
    for (const attr of Object.values(geo.attributes)) assert(!attr.array.some(x => !Number.isFinite(x)))
    geo.dispose()
    obj.material.map?.dispose()
    obj.material.dispose()
  }
  assert(Math.abs(peak - 47.2) < 0.01)
  console.log('Node geometry', { lod, batches: g.children.length, triangles, heightM: metric(peak) })
}
