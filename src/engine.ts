import * as T from 'three'
import { Controls } from './camera'
import { DEFAULTS, mobile, loadData } from './data'
import type { Data, Settings, Point, Place } from './data'
import { Router } from './route'
import { Spatial } from './spatial'

import { WeatherSystem } from './scene/atmosphere'
import { River } from './scene/river'
import { Reflections } from './scene/reflections'
import { Grove } from './scene/trees'
import { Meadow } from './scene/meadow'
import { People } from './scene/life'
import { Picking, Trail } from './scene/overlay'
import { Models } from './scene/models'
import { lampEffects } from './scene/night'
import { campusMaterial } from './scene/material'
export type FrameReport = {
  frames: number
  fps: number
  ms: number
  calls: number
  triangles: number
  geometries: number
  textures: number
  res: string
}
function settings(): Settings {
  let state: any = {}
  try {
    state = JSON.parse(localStorage.getItem('ecnu.preferences.v1') || '{}')
  } catch {}
  return { ...DEFAULTS, quality: mobile ? 1 : 2, ...state, showStats: false }
}
export class CampusApp {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  options = settings()
  data!: Data
  controls!: Controls
  router!: Router
  spatial!: Spatial
  models!: Models
  sky!: WeatherSystem
  river!: River
  trees!: Grove
  meadow!: Meadow
  people!: People
  reflections!: Reflections
  pick!: Picking
  trail!: Trail
  lighting = () => {}
  onFrame: (dt: number, t: number) => void = () => {}
  stats: FrameReport = {
    frames: 0,
    fps: 0,
    ms: 0,
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    res: '',
  }
  ready = false
  elapsed = 0
  private last = 0
  private msSince = 0
  private count = 0
  private lastSize = ''
  private running = true
  private frameRequest = 0
  private projected = new T.Vector3()
  constructor(public canvas: HTMLCanvasElement) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      powerPreference: 'high-performance',
      antialias: !mobile,
      alpha: false,
      stencil: false,
    }))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.info.autoReset = false
    renderer.setClearColor(0xc5d6e0)
    this.resize()
    window.addEventListener('resize', () => this.resize())
    document.addEventListener('visibilitychange', () => {
      this.last = 0
    })
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault()
      this.running = false
      cancelAnimationFrame(this.frameRequest)
      document.getElementById('gpu-recovery')?.removeAttribute('hidden')
    })
    canvas.addEventListener('webglcontextrestored', () => location.reload())
  }
  resize() {
    const key = [innerWidth, innerHeight, devicePixelRatio, this.options.quality].join('/')
    if (key === this.lastSize) return
    this.lastSize = key
    const q = this.options.quality
    const scale = Math.min(
      devicePixelRatio,
      (mobile ? [0.9, 1.55, 1.83, 2.2] : [0.76, 1, 1.25, 1.74])[q],
      Math.sqrt([1300000, 2100000, 3450000, 5300000][q] / (innerWidth * innerHeight)),
    )
    this.renderer.setPixelRatio(scale)
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.controls?.resize()
  }
  persist() {
    try {
      const { quality, dark, labels, trees, shadows, map, speed, motion, life } = this.options
      localStorage.setItem(
        'ecnu.preferences.v1',
        JSON.stringify({ quality, dark, labels, trees, shadows, map, speed, motion, life }),
      )
    } catch {}
    this.resize()
    this.sky.invalidate()
  }
  async init(progress: (v: number, msg: string) => void) {
    progress(0.06, '正在读取校园轮廓')
    this.data = await loadData()
    this.router = new Router(this.data.graph)
    this.spatial = new Spatial(this.data.campus)
    this.spatial.addSite(this.data.landscape)
    this.controls = new Controls(this.canvas, this.data, this.spatial, this.router, this.options)
    this.sky = new WeatherSystem(this.scene, this.renderer, this.options)
    this.river = new River(this.options, this.sky, this.data.campus.water)
    this.scene.add(this.river.mesh)
    this.reflections = new Reflections(this.renderer, this.scene, this.river, this.options)
    progress(0.18, '正在准备建筑材质')
    const [mat, trees, meadow] = await Promise.all([
      campusMaterial(this.renderer, this.sky),
      Grove.create(this.data.landscape.trees, this.scene, this.sky, this.options),
      Meadow.create(this.scene, this.sky, this.options),
    ])
    this.meadow = meadow
    this.people = new People(this.data, this.scene, this.router, this.spatial, this.options, this.sky)
    this.trees = trees
    this.models = new Models(this.scene, this.data, mat, this.sky, this.options)
    this.pick = new Picking(this.scene, this.data)
    this.trail = new Trail(this.scene, this.spatial)
    this.lighting = lampEffects(this.scene, this.sky, this.data.landscape)
    await this.models.load(t => progress(0.26 + 0.65 * t, '正在构建三维场景'))
    progress(0.925, '正在编译光照与水面材质')
    await this.models.prepare(this.controls.camera)
    this.sky.invalidate()
    this.frame(0, false)
    progress(0.96, '正在整理视角')
    this.last = 0
    this.ready = true
    this.controls.startIntro()
    this.frameRequest = requestAnimationFrame(t => this.frame(t))
    progress(1, '已就绪')
  }
  private frame(stamp: number, loop = true) {
    if (!this.running) return
    const ms = this.last > 0 ? Math.max(0, stamp - this.last) : 16
    this.last = stamp
    const dt = Math.min(0.083, ms / 1000)
    this.elapsed += dt
    const ctl = this.controls,
      cam = ctl.camera,
      r = this.renderer
    ctl.update(dt)
    this.models.update(cam, this.elapsed)
    this.trees.update(cam)
    this.meadow.update(cam)
    this.people.update(cam, this.elapsed)
    this.sky.update(cam, this.elapsed, ctl.target)
    this.lighting()
    this.trail.update(cam, this.elapsed)
    r.info.reset()
    this.reflections.update(ctl, dt, this.models.pending)
    r.render(this.scene, cam)
    this.count++
    this.msSince += ms
    const st = this.stats
    st.frames++
    if (this.msSince >= 500) {
      st.fps = Math.round((this.count * 1000) / this.msSince)
      st.ms = +(this.msSince / this.count).toFixed(2)
      this.msSince = 0
      this.count = 0
      st.res = this.canvas.width + ' × ' + this.canvas.height
    }
    st.calls = r.info.render.calls
    st.triangles = r.info.render.triangles
    st.geometries = r.info.memory.geometries
    st.textures = r.info.memory.textures
    this.onFrame(dt, this.elapsed)
    if (loop) this.frameRequest = requestAnimationFrame(t => this.frame(t))
  }
  project(p: Point, y: number) {
    const v = this.projected.set(p[0], y, p[1]).project(this.controls.camera)
    return {
      x: ((v.x + 1) * innerWidth) / 2,
      y: ((1 - v.y) * innerHeight) / 2,
      visible: v.z < 1 && v.z > -0.98 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1,
    }
  }
  go(q: Place, close = false) {
    this.controls.focus(q, close)
  }
}
