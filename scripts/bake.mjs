/** Build static geometry at two detail levels. Uses only the preprocessed local survey. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { Batch, exportBatch } from './mesh.mjs'
import { building, separate } from './buildings.mjs'
const read = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
const world = read('public/data/campus.json')
const dir = 'public/models'
mkdirSync(dir, { recursive: true })
const key = 'public/models/manifest.json'
let manifest = existsSync(key) ? read(key) : { version: 1, parts: [], signs: [], site: [] }
const flags = process.argv.slice(2)
const start = performance.now()
if (!flags.length || flags.includes('buildings')) {
  let tiles = new Map(),
    signs = []
  for (let b of world.buildings) {
    if (separate.includes(b.profile)) continue
    let [x, z] = b.center
    const id = Math.floor((x + 108) / 216) + 5 + '-' + (Math.floor((z + 90) / 210) + 5)
    if (!tiles.has(id)) tiles.set(id, [])
    tiles.get(id).push(b)
  }
  const parts = []
  for (let [key, group] of tiles) {
    let meta = { key, ids: group.map(g => g.id) }
    for (let k = 0; k <= 1; k++) {
      let geometry = new Batch()
      for (let b of group) building(geometry, b, k, signs)
      const name = 'sector-' + key + '-' + k
      meta[k ? 'near' : 'far'] = await exportBatch(geometry, dir + '/blocks/' + name + '.glb', name)
    }
    parts.push(meta)
  }
  manifest.parts = parts
  manifest.signs = signs
  console.log(tiles.size, 'sectors;', signs.length, 'entry signs')
  for (let k of ['far', 'near'])
    console.log(
      k,
      parts.reduce((s, x) => s + x[k].tris, 0),
      'triangles',
      Math.round(parts.reduce((s, x) => s + x[k].size, 0) / 1024),
      'KiB',
    )
  writeFileSync(key, JSON.stringify(manifest))
}
if (!flags.length || flags.includes('site')) {
  const { makeTerrain } = await import('./terrain.mjs')
  manifest.site = await makeTerrain(
    world,
    read('data/geodata/surfaces.json'),
    read('public/data/landscape.json'),
  )
  writeFileSync(key, JSON.stringify(manifest))
  console.log(
    'Ground and fixtures:',
    manifest.site.map(o => [o.key, o.tris, Math.round(o.size / 1024)]),
  )
}
console.log('Completed in', ((performance.now() - start) / 1000).toFixed(2), 's')
