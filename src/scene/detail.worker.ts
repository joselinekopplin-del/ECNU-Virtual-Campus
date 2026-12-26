/** Off-thread construction. Only packed attributes cross the worker boundary. */
import type { Group, Mesh, MeshStandardMaterial } from 'three'
import { buildLandmark } from './landmarks'
import { buildAthletics } from './athletics'
import { buildAdministration } from './administration'
import { buildTeaching } from './teaching'
import { buildSouthern } from './southern'
import { buildEastern } from './eastern'
import type { Request, Slice } from './detail'
self.onmessage = (e: MessageEvent<Request>) => {
  const job = e.data
  try {
    let result: Group
    if (job.kind === 'sports') result = buildAthletics(job.fields, job.stand, job.gym, 1)
    else if (job.kind === 'admin') result = buildAdministration(job.place, 1)
    else if (job.kind === 'eastern') result = buildEastern(job.place, 1)
    else if (job.kind === 'southern') result = buildSouthern(job.place, 1)
    else if (job.kind === 'teaching') result = buildTeaching(job.place, 1)
    else result = buildLandmark(job.kind, job.ctx)
    const meshes: Slice[] = [],
      transfers: ArrayBuffer[] = []
    for (const child of result.children) {
      const m = child as Mesh
      if (!m.isMesh) continue
      let attrs: Slice['attributes'] = {}
      const index = m.geometry.getIndex()!
      for (const [name, v] of Object.entries(m.geometry.attributes)) {
        attrs[name] = { values: v.array, width: v.itemSize, normalized: v.normalized }
        transfers.push(v.array.buffer as ArrayBuffer)
      }
      transfers.push(index.array.buffer as ArrayBuffer)
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
      const s = m.geometry.boundingSphere!
      meshes.push({
        name: m.name,
        material: (m.material as MeshStandardMaterial).name,
        index: index.array,
        attributes: attrs,
        cast: m.castShadow,
        recv: m.receiveShadow,
        order: m.renderOrder,
        r: s.radius,
        c: s.center.toArray(),
      })
    }
    self.postMessage(
      { id: job.id, name: result.name, signs: result.userData.signs, meshes },
      { transfer: transfers },
    )
  } catch (e) {
    self.postMessage({ id: job.id, error: e instanceof Error ? e.stack : String(e) })
  }
}
