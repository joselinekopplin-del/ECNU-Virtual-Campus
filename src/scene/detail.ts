import * as T from 'three'
import type { Place } from '../data'
import { Craft } from './landmarks/craft'
import type { Finish } from './landmarks/craft'
import type { LandmarkKind, LandmarkContext } from './landmarks'
import { material as sportMaterial, type Layer } from './athletics/batch'
import { athleticLighting } from './athletics/lighting'
import { localOffset } from './administration/plan'
import { Building } from './teaching/studio'
import { makeTeachingClearMaterial } from './teaching'
export interface Slice {
  name: string
  material: string
  index: T.TypedArray
  cast: boolean
  recv: boolean
  order: number
  r: number
  c: number[]
  attributes: Record<string, { values: T.TypedArray; width: number; normalized: boolean }>
}
export type Job =
  | { kind: LandmarkKind; ctx: LandmarkContext }
  | { kind: 'admin'; place: Place }
  | { kind: 'teaching'; place: Place }
  | { kind: 'southern'; place: Place }
  | { kind: 'eastern'; place: Place }
  | { kind: 'sports'; fields: Place[]; stand: Place; gym: Place }
export type Request = Job & { id: number }
type Package = {
  id: number
  name: string
  error?: string
  signs: Parameters<Craft['useLabels']>[0]
  meshes: Slice[]
}
function rebuild(job: Job, packet: Package) {
  let root: T.Group, writer: Craft | undefined
  let lens: T.MeshStandardMaterial | undefined
  if (job.kind === 'sports') {
    root = new T.Group()
    lens = sportMaterial('flood', 1)
  } else {
    if (job.kind === 'admin') {
      const p = job.place
      writer = new Craft('admin', {
        rings: p.rings.map(g => g[0]),
        center: localOffset(p),
        height: p.height,
        angle: 0,
        lod: 1,
      })
    } else if (job.kind === 'eastern')
      writer = new Craft('admin', {
        center: job.place.center,
        angle: 0,
        height: job.place.height,
        lod: 1,
        rings: job.place.rings[0],
      })
    else if (job.kind === 'southern')
      writer = new Craft('admin', {
        center: job.place.center,
        angle: 0,
        height: job.place.height,
        lod: 1,
        rings: job.place.rings.map(p => p[0]),
      })
    else if (job.kind === 'teaching') writer = new Building(job.place, 1).c
    else writer = new Craft(job.kind, job.ctx)
    writer.useLabels(packet.signs || [])
    root = writer.finish()
    if (job.kind === 'teaching' || job.kind === 'eastern' || job.kind === 'southern')
      root.userData.landmark = job.place.id
  }
  root.name = packet.name
  for (let item of packet.meshes) {
    let m: T.MeshStandardMaterial
    if (job.kind === 'sports') {
      const key = item.name.split('.').at(-1) as Layer
      m = key === 'flood' ? lens! : sportMaterial(key, 1)
      athleticLighting(m, key, lens!.emissive)
    } else {
      const surface = item.material.split('-').at(-1)!
      m = surface === 'clear' ? makeTeachingClearMaterial() : writer!.material(surface as Finish)
    }
    const g = new T.BufferGeometry()
    for (let [key, a] of Object.entries(item.attributes))
      g.setAttribute(key, new T.BufferAttribute(a.values, a.width, a.normalized))
    g.setIndex(new T.BufferAttribute(item.index, 1))
    g.boundingSphere = new T.Sphere(new T.Vector3().fromArray(item.c), item.r)
    const obj = new T.Mesh(g, m)
    obj.name = item.name
    obj.castShadow = item.cast
    obj.receiveShadow = item.recv
    obj.renderOrder = item.order
    root.add(obj)
  }
  return root
}
/** A single worker keeps allocation bursts bounded. It is optional on browsers without module workers. */
export class DetailLoader {
  private builder?: Worker
  private next = 1
  private listeners = new Map<number, { ok: (p: Package) => void; fail: () => void }>()
  private enabled = typeof Worker !== 'undefined'
  private timeout = 0
  private ensureWorker() {
    if (this.builder) return
    const worker = (this.builder = new Worker(new URL('./detail.worker.ts', import.meta.url), {
      type: 'module',
      name: 'ECNU Geometry',
    }))
    worker.onmessage = (evt: MessageEvent<Package>) => {
      const h = this.listeners.get(evt.data.id)
      if (!h) return
      this.listeners.delete(evt.data.id)
      if (evt.data.error) h.fail()
      else h.ok(evt.data)
      if (this.listeners.size === 0) {
        window.clearTimeout(this.timeout)
        this.timeout = window.setTimeout(() => {
          if (this.listeners.size === 0) {
            this.builder?.terminate()
            this.builder = undefined
          }
        }, 45000)
      }
    }
    worker.onerror = () => {
      for (const h of this.listeners.values()) h.fail()
      this.listeners.clear()
      this.enabled = false
      this.builder?.terminate()
      this.builder = undefined
    }
  }
  async load(job: Job, fallback: () => T.Group) {
    if (!this.enabled) return fallback()
    const id = this.next++
    try {
      this.ensureWorker()
      const packet = await new Promise<Package>((res, rej) => {
        this.listeners.set(id, {
          ok: res,
          fail: () => rej(new Error('Geometry worker did not return a valid model')),
        })
        this.builder!.postMessage({ ...job, id })
      })
      return rebuild(job, packet)
    } catch (e) {
      this.listeners.delete(id)
      console.warn('使用兼容构建方式', job.kind, e)
      return fallback()
    }
  }
}
