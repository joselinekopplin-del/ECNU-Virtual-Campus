import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { WeatherSystem } from './atmosphere'
import { buildLandmark } from './landmarks'
import { buildTeaching } from './teaching'
import { buildSouthern } from './southern'
import { buildEastern } from './eastern'
import { DetailLoader, type Job } from './detail'
import type { LandmarkKind } from './landmarks/plan'
import { buildAthletics } from './athletics'
import { buildRailway, buildRailwayAsync } from './railway'
import { buildAdministration } from './administration'
import { buildBridges, buildBridgesAsync } from './bridges'
import { asset } from '../data'
import type { Data, Settings, Asset, Sign } from '../data'
type Pair = {
  name: string
  box: T.Box3
  far?: T.Object3D
  near?: T.Object3D
  load: () => Promise<T.Object3D>
  last: number
  waiting: boolean
  nearOnly?: boolean
  custom?: boolean
  active?: boolean
}
function geometryBox(a: Asset) {
  return new T.Box3(new T.Vector3().fromArray(a.min), new T.Vector3().fromArray(a.max))
}
export function disposeObject(obj: T.Object3D, shared?: T.Material) {
  obj.removeFromParent()
  const mats = new Set<T.Material>(),
    geo = new Set<T.BufferGeometry>()
  obj.traverse(o => {
    if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
      geo.add(o.geometry)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m !== shared) mats.add(m)
    }
  })
  for (let g of geo) g.dispose()
  for (let m of mats) {
    if (
      m instanceof T.MeshStandardMaterial ||
      m instanceof T.MeshBasicMaterial ||
      m instanceof T.PointsMaterial
    )
      m.map?.dispose()
    m.dispose()
  }
}
// Draw a single compact texture atlas for Chinese plaques. All signs share a draw call.
export function signsMesh(data: Data) {
  const list = data.models.signs
  const canvas = document.createElement('canvas')
  const width = 406,
    h = 88,
    cols = 5
  canvas.width = width * cols
  canvas.height = h * Math.ceil(list.length / cols)
  const ctx = canvas.getContext('2d')!
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  list.forEach((s: Sign, i) => {
    const col = i % cols,
      row = Math.floor(i / cols),
      x = col * width,
      y = row * h
    let text = s.text || data.byId.get(s.id)?.name || ''
    if (text.startsWith('本科生公寓')) text = text.replace('本科生公寓', '')
    if (text.startsWith('研究生公寓')) text = text.replace('研究生公寓', '')
    if (text.startsWith('青年教师')) text = text.replace('青年教师公寓', '')
    ctx.save()
    ctx.translate(x + width * 0.5, y + h * 0.5)
    ctx.font = '600 58px "Microsoft YaHei",sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = s.light ? '#fff9df' : '#782d29'
    if (s.round) {
      ctx.font = '700 68px Georgia,serif'
      ctx.fillStyle = '#292e37'
      ctx.scale(5.25, 1)
      ctx.fillText(text, 0, 3, 64)
    } else if (s.vertical) {
      for (let j = 0; j < text.length; j++) {
        ctx.save()
        ctx.translate(-width * 0.41 + width * 0.82 * (j / (text.length - 1)), 0)
        ctx.rotate(-Math.PI / 2)
        ctx.fillText(text[j], 0, 0, 67)
        ctx.restore()
      }
    } else ctx.fillText(text, 0, 2, width * 0.92)
    ctx.restore()
    for (let [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const x0 = (u - 0.5) * s.w
      pos.push(s.p[0] + x0 * Math.cos(s.a), s.y + (0.5 - v) * s.h, s.p[1] + x0 * Math.sin(s.a))
      const U = s.vertical ? v : u,
        V = s.vertical ? 1 - u : v
      uv.push((x + 2 + U * (width - 4)) / canvas.width, 1 - (y + 2 + V * (h - 4)) / canvas.height)
    }
    const k = i * 4
    indices.push(k, k + 2, k + 1, k, k + 3, k + 2)
  })
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      map: tex,
      alphaTest: 0.29,
      side: T.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  )
  m.name = '建筑铭牌'
  return m
}
export class Models {
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  private root = new T.Group()
  pairs: Pair[] = []
  pending = 0
  private activeTick = 0
  private errors = new Set<string>()
  private details = new DetailLoader()
  private rt = new T.WebGLRenderTarget(8, 8)
  private camera?: T.PerspectiveCamera
  constructor(
    public scene: T.Scene,
    public data: Data,
    public mat: T.MeshStandardMaterial,
    public sky: WeatherSystem,
    public settings: Settings,
  ) {
    scene.add(this.root)
    this.root.name = '测绘底图与分区建筑'
  }
  async prepare(camera: T.PerspectiveCamera, root: T.Object3D = this.scene) {
    this.camera = camera
    const r = this.sky.renderer
    if (!r.extensions.has('KHR_parallel_shader_compile') && root !== this.scene) return
    // Reflections require linear-output programs in addition to the monitor colour space.
    // Pin the render target only while scheduling compilation, not during the asynchronous wait.
    const compile = (target: T.WebGLRenderTarget | null) => {
      const old = r.getRenderTarget()
      try {
        r.setRenderTarget(target)
        return r.compileAsync(root, camera, this.scene)
      } finally {
        r.setRenderTarget(old)
      }
    }
    await compile(null)
    if (this.settings.quality !== 0) await compile(this.rt)
  }
  private async fetchMesh(a: Asset, cast = true) {
    const loaded = await this.loader.loadAsync(asset(a.path))
    const group = loaded.scene
    group.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      const initial = o.material as T.Material
      initial.dispose()
      o.material = this.mat
      o.frustumCulled = true
      o.castShadow = cast
      o.receiveShadow = true
      o.geometry.computeBoundingSphere()
    })
    this.root.add(group)
    return group
  }
  private procedural(group: T.Group) {
    group.traverse(o => {
      if (o instanceof T.Mesh) {
        if (o.material instanceof T.MeshStandardMaterial && o.material.transparent) o.castShadow = false
      }
    })
    this.sky.include(group)
    this.root.add(group)
    return group
  }
  async load(progress: (v: number) => void) {
    const { models, campus } = this.data
    const tasks: (() => Promise<void>)[] = []
    for (const s of models.site) {
      const load = () => this.fetchMesh(s, s.shadow)
      if (s.near)
        this.pairs.push({
          box: geometryBox(s),
          load,
          name: s.key!,
          nearOnly: true,
          last: 0,
          waiting: false,
        })
      else
        tasks.push(async () => {
          await load()
        })
    }
    for (const tile of models.parts) {
      const pair: Pair = {
        name: 'block ' + tile.key,
        box: geometryBox(tile.far),
        load: () => this.fetchMesh(tile.near),
        last: 0,
        waiting: false,
      }
      tasks.push(async () => {
        pair.far = await this.fetchMesh(tile.far)
      })
      this.pairs.push(pair)
    }
    const special = ['southgate', 'westgate', 'library', 'physics', 'optics', 'xiayu', 'union']
    const add = (name: string, box: T.Box3, fn: (lod: 0 | 1) => T.Group, job?: Job) => {
      const far = this.procedural(fn(0))
      const load = async () => {
        const group = job
          ? await this.details.load(job, () => fn(1))
          : name === 'bridges'
            ? await buildBridgesAsync(campus.decks, 1)
            : name === 'railway'
              ? await buildRailwayAsync(campus.rail, 1)
              : fn(1)
        group.visible = false
        return this.procedural(group)
      }
      this.pairs.push({ box, name, far, load, custom: true, last: 0, waiting: false })
    }
    for (let p of campus.buildings.filter(
      p =>
        special.includes(p.profile) ||
        ['teaching', 'coast', 'greenchem', 'humanities', 'finance', 'language'].includes(p.profile),
    )) {
      const box = new T.Box3()
      for (let r of p.solids!)
        for (let [x, z] of r[0]) {
          box.expandByPoint(new T.Vector3(x, 0, z))
          box.expandByPoint(new T.Vector3(x, p.height, z))
        }
      if (p.profile === 'teaching')
        add(p.id, box, lod => buildTeaching(p, lod), { kind: 'teaching', place: p })
      else if (['finance', 'language', 'humanities'].includes(p.profile))
        add(p.id, box, lod => buildEastern(p, lod), { kind: 'eastern', place: p })
      else if (p.profile === 'coast' || p.profile === 'greenchem')
        add(p.id, box, lod => buildSouthern(p, lod), { kind: 'southern', place: p })
      else {
        const kind = p.profile as LandmarkKind
        const ctx = {
          center: p.center,
          height: p.height,
          angle: p.angle,
          rings: p.rings.map(g => g[0]),
          lod: 1 as const,
        }
        add(kind, box, lod => buildLandmark(kind, { ...ctx, lod }), { kind, ctx })
      }
    }
    const admin = campus.buildings.find(p => p.profile === 'admin')!
    add(
      'administration',
      new T.Box3(new T.Vector3(99, 0, 498), new T.Vector3(222, 49, 610)),
      lod => buildAdministration(admin, lod),
      { kind: 'admin', place: admin },
    )
    const gym = campus.buildings.find(p => p.profile === 'gym')!,
      stand = campus.buildings.find(p => p.profile === 'stand')!
    add(
      'sports',
      new T.Box3(new T.Vector3(-621, 0, -455), new T.Vector3(275, 27, 41)),
      lod => buildAthletics(campus.fields, stand, gym, lod),
      { kind: 'sports', fields: campus.fields, stand, gym },
    )
    add('railway', new T.Box3(new T.Vector3(-700, -4, -469), new T.Vector3(270, 6, -296)), lod =>
      buildRailway(campus.rail, lod),
    )
    add('bridges', new T.Box3(new T.Vector3(-462, 0, -475), new T.Vector3(368, 4, 624)), lod =>
      buildBridges(campus.decks, lod),
    )

    this.root.add(signsMesh(this.data))
    let done = 0
    const worker = async () => {
      while (tasks.length) {
        const task = tasks.shift()!
        await task()
        done++
        progress(done / (tasks.length + done + 1))
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
    this.sky.invalidate()
    progress(1)
  }
  private want(t: Pair, camera: T.PerspectiveCamera) {
    const p = camera.position
    if (t.name === 'railway') return t.box.distanceToPoint(p) < 196
    if (t.name === 'bridges') {
      if (p.y > 158) return false
      return this.data.campus.decks.some(d => (p.x - d.a[0]) ** 2 + (p.z - d.a[1]) ** 2 < 220 ** 2)
    }
    const max =
      t.name === 'sports'
        ? 213
        : t.custom
          ? [170, 275, 335, 460][this.settings.quality]
          : t.nearOnly
            ? [65, 120, 177, 230][this.settings.quality]
            : [53, 95, 147, 210][this.settings.quality]
    return t.box.distanceToPoint(p) < max * (t.active ? 1.17 : 1)
  }
  update(cam: T.PerspectiveCamera, time: number) {
    if (time - this.activeTick < 0.073) return
    this.activeTick = time
    const queue: Pair[] = []
    for (let pair of this.pairs) {
      const want = this.want(pair, cam)
      pair.active = want
      if (want) pair.last = time
      if (want && !pair.near && !pair.waiting && !this.errors.has(pair.name)) queue.push(pair)
      if (pair.near) {
        if (pair.near.visible !== want) this.sky.invalidate()
        pair.near.visible = want
        if (pair.far) pair.far.visible = !want
        const keepSeconds = (pair.custom ? [26, 48, 68, 95] : [12, 20, 33, 46])[this.settings.quality]
        if (!want && time - pair.last > keepSeconds) {
          if (pair.custom) this.sky.release(pair.near)
          disposeObject(pair.near, this.mat)
          pair.near = undefined
        }
      }
    }
    queue.sort(
      (a, b) =>
        Number(b.custom) - Number(a.custom) ||
        a.box.distanceToPoint(cam.position) - b.box.distanceToPoint(cam.position),
    )
    for (const p of queue) {
      if (this.pending >= 2) break
      p.waiting = true
      this.pending++
      p.load()
        .then(async obj => {
          obj.visible = false
          if (p.custom && this.camera) await this.prepare(this.camera, obj)
          p.near = obj
          obj.visible = !!p.active
          if (p.far) p.far.visible = !obj.visible
          this.sky.invalidate()
        })
        .catch(e => {
          this.errors.add(p.name)
          console.error('模型加载失败', p.name, e)
        })
        .finally(() => {
          p.waiting = false
          this.pending--
        })
      if (p.custom) break
    }
  }
}
