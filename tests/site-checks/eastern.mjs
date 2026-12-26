import fs from 'node:fs'
import { Vector3, Raycaster, Box3 } from 'three'
import { buildEastern } from '../../src/scene/eastern/index.ts'
import { humanitiesPlan } from '../../src/scene/eastern/humanities.ts'
import { languagePlan } from '../../src/scene/eastern/language.ts'
import { financePlan } from '../../src/scene/eastern/finance.ts'
import { localRings } from '../../src/scene/eastern/base.ts'
const ids = ['r3900454', 'r7102102', 'w288190696']
const db = JSON.parse(fs.readFileSync('public/data/campus.json', 'utf8')).buildings
const shapes = {},
  report = {}
for (const [i, id] of ids.entries()) {
  const place = db.find(b => b.id === id)
  const item = {}
  shapes[id] = {
    source: localRings(place),
    parts: [humanitiesPlan, financePlan, languagePlan][i](place),
  }
  for (const lod of [0, 1]) {
    const group = buildEastern(place, lod)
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
      [[-81, 2.21, 4], [1, 0, 0], 52],
      [[-58, 1.99, 4], [1, 0, 0], 41],
      [[-47, 2, 35], [0.7071, 0, -0.7071], 54],
    ][i]
    const probes = [
      [
        [11.74, -33.06],
        [-28.82, -29.38],
        [46.57, -4.47],
        [0.05, 0.77],
        [-16.42, 36.82],
      ],
      [[10, -3]],
      [],
    ][i]
    const voids = probes.map(
      ([a, b]) =>
        new Raycaster(new Vector3(x + a, 34, z + b), new Vector3(0, -1, 0), 0, 33.7).intersectObject(
          group,
          true,
        ).length,
    )
    const ray = new Raycaster(
      new Vector3(...check[0]).add(new Vector3(x, 0, z)),
      new Vector3(...check[1]).normalize(),
      0.01,
      check[2],
    )
    const hits = ray.intersectObject(group, true)
    item[lod] = {
      triangles: triangles + group.userData.signs.reduce((n, s) => n + (lod && s.brush ? 4 : 2), 0),
      duplicate,
      reversed,
      tiny,
      signs,
      entranceHits: hits.length,
      voids,
    }
    console.log(id, lod, JSON.stringify(item[lod]))
    if (duplicate || reversed || tiny || !hits.length || voids.some(v => v !== 0)) process.exitCode = 1
    for (const o of group.children) {
      o.geometry.dispose()
      o.material.map?.dispose()
      o.material.dispose()
    }
  }
  report[id] = item
}
fs.writeFileSync('docs/eastern-geometry.json', JSON.stringify({ shapes, report }, null, 2))
