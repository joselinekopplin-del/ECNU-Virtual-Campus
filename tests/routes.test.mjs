import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { test } from 'node:test'
const out = await build({
  stdin: {
    contents: `export {Router,sample} from './src/route.ts';export {Spatial} from './src/spatial.ts';export {distance,findPlaces,contains} from './src/data.ts'`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  platform: 'node',
  format: 'esm',
  write: false,
  bundle: true,
  define: { 'import.meta.env.BASE_URL': '"./"' },
  banner: { js: 'const matchMedia=()=>({matches:false})' },
})
const { Router, Spatial, distance, findPlaces, contains } = await import(
  'data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64')
)
const read = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
const campus = read('public/data/campus.json'),
  graph = read('public/data/navigation.json'),
  landscape = read('public/data/landscape.json'),
  sites = [...campus.buildings, ...campus.fields, ...campus.places]
const router = new Router(graph),
  geo = new Spatial(campus)
geo.addSite(landscape)
const adjacent = Array.from(graph.nodes, () => []),
  nodePairs = new Set()
for (const [a, b] of graph.edges) {
  const w = distance(graph.nodes[a], graph.nodes[b])
  adjacent[a].push([b, w])
  adjacent[b].push([a, w])
  nodePairs.add(a + '-' + b)
  nodePairs.add(b + '-' + a)
}
// Separate queue relaxation for all destinations, independent of the production A* heap.
function reference(source) {
  const best = new Float64Array(graph.nodes.length).fill(Infinity)
  const queue = [source],
    inQ = new Set(queue)
  best[source] = 0
  for (let i = 0; i < queue.length; i++) {
    let node = queue[i]
    inQ.delete(node)
    for (let [to, c] of adjacent[node]) {
      const candidate = best[node] + c
      if (candidate + 1e-8 >= best[to]) continue
      best[to] = candidate
      if (!inQ.has(to)) {
        queue.push(to)
        inQ.add(to)
      }
    }
  }
  return best
}
const report = {
  sites: sites.length,
  buildings: campus.buildings.length,
  accessible: sites.filter(q => q.node != null).length,
  networkNodes: graph.nodes.length,
  networkEdges: graph.edges.length,
}
test('Names and search aliases resolve to the intended site', () => {
  assert.equal(new Set(sites.map(p => p.id)).size, sites.length)
  const aliases = {
    精谱: 'w535583343',
    光学大楼: 'w535583343',
    图书馆: 'w544282891',
    物理学院: 'w288190697',
    一教: 'w288190693',
    第二教: 'w288190692',
    三教: 'w288190683',
    西门: 'westgate',
    正门: 'southgate',
    研究生14号楼: 'w287716146',
    行政楼: 'w288190701',
    河西食堂: 'w288194917',
    秋实阁: 'w288194924',
    大师门: 'mastergate',
    大学生活动中心: 'w288190703',
    大夏门: 'eastgate',
    tsg: 'w544282891',
    图书管: 'w544282891',
    华师大闵行校区图书馆: 'w544282891',
    物理系: 'w288190697',
    '3j': 'w288190683',
  }
  for (let [name, expected] of Object.entries(aliases))
    assert.equal(findPlaces(sites, name, 1)[0]?.id, expected, name)
  report.verifiedAliases = Object.keys(aliases).length
})
test('All navigable pairs are reachable, follow actual graph edges and agree with independent path lengths', () => {
  const list = sites.filter(p => p.node != null)
  let count = 0,
    gap = 0,
    longest = 0
  for (let i = 0; i < list.length; i++) {
    const a = list[i],
      ref = reference(a.node)
    assert(!ref.includes(Infinity), 'disconnected')
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j],
        route = router.route(a.node, b.node)
      assert.ok(route)
      assert.equal(route.nodes[0], a.node)
      assert.equal(route.nodes.at(-1), b.node)
      assert(Math.abs(route.length - ref[b.node]) < 1e-5)
      for (let j = 1; j < route.nodes.length; j++)
        assert(nodePairs.has(route.nodes[j - 1] + '-' + route.nodes[j]))
      count++
      gap = Math.max(gap, Math.abs(route.length - ref[b.node]))
      longest = Math.max(longest, route.length)
    }
  }
  report.allPairs = count
  report.maxShortestDifferenceM = gap
  report.longestRouteM = Math.round(longest * 100) / 100
})
test('Every path edge is walkable with the runtime collision radius', () => {
  const collisions = [],
    allById = {}
  let count = 0,
    crossings = 0,
    maximumGradeChange = 0
  for (let e = 0; e < graph.edges.length; e++) {
    const [a, b] = graph.edges[e],
      p = graph.nodes[a],
      q = graph.nodes[b]
    const n = Math.ceil(distance(p, q) / 0.18)
    let yPrev = geo.ground(p)
    for (let j = 0; j <= n; j++) {
      const r = [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]
      const h = geo.ground(r)
      maximumGradeChange = Math.max(Math.abs(yPrev - h), maximumGradeChange)
      yPrev = h
      count++
      if (geo.water(r)) crossings++
      if (geo.legal(r)) continue
      let obj = geo.at(r)
      let reason =
        obj?.place?.id || (obj ? 'object-height-' + obj.height : geo.water(r) ? 'water' : 'boundary')
      collisions.push({ road: graph.way[e], p: r.map(v => +v.toFixed(2)), reason })
      allById[reason] = (allById[reason] || 0) + 1
    }
  }
  report.routeSamples = count
  report.samplesAboveWater = crossings
  report.maxStepM = +maximumGradeChange.toFixed(3)
  report.obstructions = collisions.length
  report.obstructionTypes = allById
  if (collisions.length) {
    writeFileSync('.tmp/blocked.json', JSON.stringify(collisions, null, 2))
    console.log(allById, collisions.slice(0, 3))
  }
  assert.equal(collisions.length, 0)
  assert(maximumGradeChange < 0.33)
})
test('All site obstacles stop a fast walk and out-of-bounds moves are stopped', () => {
  let tests = 0
  for (let b of campus.buildings)
    for (let [r] of b.solids) {
      for (let j = 0; j < r.length; j++) {
        const p = r[j],
          q = r[(j + 1) % r.length]
        const len = distance(p, q)
        if (len < 1.2) continue
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
          s = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len]
        for (let k of [-1, 1]) {
          const a = [mid[0] + 1.5 * k * s[0], mid[1] + 1.5 * k * s[1]],
            z = [mid[0] - 0.6 * k * s[0], mid[1] - 0.6 * k * s[1]]
          if (!geo.legal(a) || !geo.at(z, 0, 0)) continue
          const v = geo.step(a, [z[0] - a[0], z[1] - a[1]])
          assert(geo.legal(v))
          assert(distance(v, z) > 0.12)
          tests++
        }
      }
    }
  for (const p of [
    [1042, 1022],
    [1012, -932],
    [-1000, 980],
    [-948, -986],
  ])
    assert(!geo.legal(p))
  const unbridged = campus.water.some(([r]) =>
    r.some(p => geo.water(p) && geo.bridge(p) === undefined && !geo.legal(p)),
  )
  assert(unbridged)
  report.wallStops = tests
  report.mapBoundaryChecks = 4
  assert(tests > 300)
})
test('Pedestrian collision height over mapped decks remains finite and continuous', () => {
  const bridgeIDs = new Set(graph.way)
  let n = 0,
    max = 0
  for (const d of campus.decks) {
    if (!bridgeIDs.has(d.id) && d.id !== 'guanghua') continue
    const p = d.p || [d.a, d.b]
    for (let j = 1; j < p.length; j++) {
      let a = p[j - 1],
        b = p[j],
        prev = geo.ground(a)
      for (let t = 1; t <= 200; t++) {
        let q = [a[0] + (b[0] - a[0]) * t * 0.005, a[1] + (b[1] - a[1]) * t * 0.005]
        const y = geo.ground(q)
        assert(Number.isFinite(y) && y >= 0.04 && y < 3.1)
        n++
        max = Math.max(max, Math.abs(y - prev))
        prev = y
      }
    }
  }
  report.bridgeHeightSamples = n
  report.maxDeckSampleStepM = +max.toFixed(3)
  assert(max < 0.38)
})
test.after(() => {
  writeFileSync('docs/route-regression.json', JSON.stringify(report, null, 2))
})
