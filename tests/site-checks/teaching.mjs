import fs from 'node:fs'
import { Vector3, Raycaster, Box3 } from 'three'
import { Building } from '../../src/scene/teaching/studio.ts'
import { buildTeaching } from '../../src/scene/teaching/index.ts'
const ids = ['w288190693', 'w288190692', 'w288190683', 'w288190684']
const db = JSON.parse(fs.readFileSync('public/data/campus.json', 'utf8')).buildings
const shapes = {},
  report = {}
const original = Building.prototype.recesses
Building.prototype.recesses = function (cuts) {
  const result = original.call(this, cuts)
  if (!(this.id in shapes)) shapes[this.id] = []
  shapes[this.id].push(result)
  return result
}
for (const [i, id] of ids.entries()) {
  const place = db.find(b => b.id === id)
  const item = {}
  for (const lod of [0, 1]) {
    const group = buildTeaching(place, lod)
    group.updateMatrixWorld(true)
    let triangles = 0,
      duplicate = 0,
      reversed = 0,
      tiny = 0
    for (const m of group.children) {
      const idx = m.geometry.index.array,
        pos = m.geometry.getAttribute('position'),
        norm = m.geometry.getAttribute('normal')
      triangles += idx.length / 3
      const seen = new Map()
      for (let t = 0; t < idx.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map(k => new Vector3().fromBufferAttribute(pos, idx[t + k]))
        const hash = [a, b, c]
          .map(q => q.toArray().join(';'))
          .sort()
          .join('|')
        if (seen.has(hash)) {
          if (duplicate < 2)
            console.log(id, lod, m.name, 'DUP', t / 3, seen.get(hash) / 3, hash.slice(0, 60))
          duplicate++
        }
        seen.set(hash, t)
        const n = b.sub(a).cross(c.sub(a)),
          ref = new Vector3().fromBufferAttribute(norm, idx[t])
        if (!isFinite(n.length()) || n.length() < 2e-10) tiny++
        if (n.dot(ref) < 0) reversed++
      }
    }
    const signs = group.userData.signs.length
    const [x, z] = place.center
    const check = [
      [[-22, 2, -11], [0, 0, 1], 30],
      [[-5, 2, 27], [0, 0, -1], 34],
      [[-21, 2, -35], [0, 0, 1], 47],
      [[19, 2, 41], [0, 0, -1], 42],
    ][i]
    const up = new Vector3(0, 1, 0)
    const ray = new Raycaster(
      new Vector3(...check[0]).applyAxisAngle(up, -place.angle).add(new Vector3(x, 0, z)),
      new Vector3(...check[1]).applyAxisAngle(up, -place.angle),
      0.01,
      check[2],
    )
    const hits = ray.intersectObject(group, true)
    item[lod] = {
      triangles: triangles + signs * 2,
      duplicate,
      reversed,
      tiny,
      signs,
      entranceHits: hits.length,
    }
    console.log(id, lod, JSON.stringify(item[lod]))
    if (duplicate || reversed || tiny || !hits.length) process.exitCode = 1
    for (const o of group.children) {
      o.geometry.dispose()
      o.material.map?.dispose()
      o.material.dispose()
    }
  }
  report[id] = item
}
fs.writeFileSync('docs/teaching-geometry.json', JSON.stringify({ shapes, report }, null, 2))
