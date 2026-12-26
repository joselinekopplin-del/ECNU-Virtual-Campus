/** Cross-check the exported file set and decode the interchange GLBs without loading an engine scene. */
import { readFileSync, statSync, existsSync, readdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { resolve, relative, join } from 'node:path'
const read = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
const db = read('BUILDING_DATABASE.json'),
  map = read('dist/data/campus.json'),
  graph = read('dist/data/navigation.json')
const places = [...map.buildings, ...map.fields, ...map.places]
const assets = read('dist/models/manifest.json')
function glb(name, meshopt = false) {
  const v = readFileSync(name)
  assert.equal(v.toString('ascii', 0, 4), 'glTF')
  assert.equal(v.readUInt32LE(4), 2)
  assert.equal(v.readUInt32LE(8), v.length)
  const doc = JSON.parse(v.toString('utf8', 20, 20 + v.readUInt32LE(12)))
  assert(doc.meshes?.length > 0)
  if (meshopt) assert(doc.extensionsRequired.includes('EXT_meshopt_compression'))
  for (const f of [...(doc.images || []), ...(doc.buffers || [])])
    assert(!f.uri || f.uri.startsWith('data:'))
  return {
    meshes: doc.meshes.length,
    images: doc.images?.length || 0,
    bytes: v.length,
    nodes: doc.nodes.length,
  }
}
const manifest = [...assets.site, ...assets.parts.flatMap(t => [t.far, t.near])]
for (let x of manifest) {
  const src = 'public/' + x.path,
    out = 'dist/' + x.path
  assert.equal(statSync(out).size, x.size)
  assert.equal(glb(out, true).bytes, x.size)
  assert(readFileSync(src).equals(readFileSync(out)), x.path)
}
const files = p =>
  readdirSync(p, { withFileTypes: true }).flatMap(o =>
    o.isDirectory() ? files(join(p, o.name)) : [join(p, o.name)],
  )
for (let f of files('public')) {
  assert(readFileSync(f).equals(readFileSync(join('dist', relative('public', f)))), f)
}
assert.equal(files('dist/models').filter(p => p.endsWith('.glb')).length, manifest.length)
for (let f of files('dist/textures').filter(p => p.endsWith('.ktx2'))) {
  const x = readFileSync(f)
  assert.equal(x.readUInt32LE(20), 1024)
  assert.equal(x.readUInt32LE(24), 1024)
  assert(x.readUInt32LE(40) > 1)
}
assert(readFileSync('dist/index.html', 'utf8').includes('./assets/'))
const points = places.filter(p => p.node != null)
assert.equal(new Set(places.map(q => q.id)).size, places.length)
for (let p of points) assert.deepEqual(graph.nodes[p.node], p.access)
assert.deepEqual(
  db.map(b => b.id),
  map.buildings.map(q => q.id),
)
for (let b of db) {
  assert(
    b.coordinatesWGS84[0] > 121.43 &&
      b.coordinatesWGS84[0] < 121.47 &&
      b.coordinatesWGS84[1] > 31.02 &&
      b.coordinatesWGS84[1] < 31.05,
  )
  assert(b.description && b.source && b.basis && b.shapeBasis && b.height > 0)
}
const m = read('models/landmarks/manifest.json')
for (const r of Object.values(m.records)) {
  let file = glb('models/landmarks/' + r.file)
  assert(file.images > 0)
  assert.equal(file.bytes, r.bytes)
}
const modelPath = 'models/ECNU-Minhang.glb'
const all = existsSync(modelPath) ? glb(modelPath) : null
if (all) assert.equal(all.bytes, read('models/ECNU-Minhang.json').bytes)
else console.info('Full GLB is a separate Release asset. Its integrity was not tested in this checkout.')
const shots = read('screenshots/index.json')
assert.equal(shots.frames.length, 30)
for (let frame of shots.frames) {
  const f = readFileSync(join('screenshots', frame.src))
  assert.equal(f.readUInt16BE(0), 0xffd8)
  assert(f.length > 10000)
}
assert.equal(0, shots.errors.length)
for (let doc of [...files('docs'), ...readdirSync('.')].filter(n => n.endsWith('.md'))) {
  const refs = [...readFileSync(doc, 'utf8').matchAll(/\]\(([^)]+)\)/g)]
  for (let [, u] of refs)
    if (!u.includes('://') && !u.startsWith('#'))
      assert(existsSync(resolve(doc, '..', decodeURI(u.split('#')[0]))), doc + ' broken link ' + u)
}
const result = {
  sites: places.length,
  reachable: points.length,
  buildings: db.length,
  pictures: read('dist/photos/index.json').length,
  externalLinks: read('dist/photos/links.json').length,
  shots: shots.frames.length,
  models: manifest.length,
  siteBatches: assets.site.length,
  sectorCount: assets.parts.length,
  wholeCampus: all,
  standalone: Object.keys(m.records).length,
  distFiles: files('dist').length,
  distSize: files('dist').reduce((s, p) => s + statSync(p).size, 0),
  verified: Boolean(all),
  webAssetsVerified: true,
}
writeFileSync('docs/delivery-check.json', JSON.stringify(result, null, 2))
console.log(JSON.stringify(result))
