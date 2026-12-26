import * as T from 'three'
import type { Settings } from '../data'
import type { Controls } from '../camera'
import type { River } from './river'
/** One local reflection probe, refreshed one face at a time only when a camera settles.
 * A far/low-quality scene uses the same prefiltered atmospheric sky as the fallback.
 */
export class Reflections {
  private cube: T.WebGLCubeRenderTarget
  private camera: T.CubeCamera
  private generator: T.PMREMGenerator
  private local?: T.WebGLRenderTarget
  private face = -1
  private stableFor = 0
  private last = new T.Vector3(0, -500, 0)
  private signature = ''
  private skyMap: T.Texture | null
  private enabled: boolean
  private stamp = 0
  constructor(
    private renderer: T.WebGLRenderer,
    private scene: T.Scene,
    private river: River,
    private settings: Settings,
  ) {
    this.enabled = renderer.extensions.has('EXT_color_buffer_float')
    this.cube = new T.WebGLCubeRenderTarget(256, {
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      generateMipmaps: false,
    })
    this.camera = new T.CubeCamera(0.5, 1250, this.cube)
    this.camera.coordinateSystem = renderer.coordinateSystem
    this.camera.updateCoordinateSystem()
    this.generator = new T.PMREMGenerator(renderer)
    if (this.enabled && settings.quality === 3) {
      this.generator.compileCubemapShader()
      const old = renderer.getRenderTarget()
      for (let side = 0; side < 6; side++) {
        renderer.setRenderTarget(this.cube, side)
        renderer.clear()
      }
      renderer.setRenderTarget(old)
      this.local = this.generator.fromCubemap(this.cube.texture)
    }
    this.skyMap = scene.environment
  }
  update(ctl: Controls, dt: number, pending: number) {
    const camera = ctl.camera,
      p = camera.position
    if (!this.enabled) return
    const key = [this.settings.weather, this.settings.season, this.settings.hour].join('/')
    if (this.scene.environment !== this.local?.texture) this.skyMap = this.scene.environment
    if (key !== this.signature || p.y > 123 || this.settings.quality < 3 || p.distanceTo(this.last) > 180) {
      this.scene.environment = this.skyMap
      if (key !== this.signature) {
        this.signature = key
        this.last.set(0, -500, 0)
        this.face = -1
      }
    }
    if (this.local && this.last.distanceTo(p) < 26 && this.settings.quality === 3 && p.y <= 123)
      this.scene.environment = this.local.texture
    if (
      ctl.moving ||
      pending ||
      ctl.transitioning ||
      p.y > 123 ||
      this.settings.quality < 3 ||
      ctl.mode === 'tour'
    ) {
      this.stableFor = 0
      this.face = -1
      return
    }
    this.stableFor += dt
    if (this.stableFor < 0.62 || p.distanceTo(this.last) < 26 || performance.now() - this.stamp < 900)
      return
    if (this.face < 0) {
      this.face = 0
      this.camera.position.copy(p)
      this.camera.position.y = Math.max(2.7, Math.min(23, p.y))
      this.camera.updateMatrixWorld(true)
    }
    if (this.face < 6) {
      const r = this.renderer,
        old = r.getRenderTarget(),
        shadow = r.shadowMap.needsUpdate
      const oldVisible = this.river.mesh.visible
      this.river.mesh.visible = false
      const hidden: T.Object3D[] = []
      this.scene.traverseVisible(obj => {
        if (obj.renderOrder >= 100 && obj.renderOrder < 200) {
          hidden.push(obj)
          obj.visible = false
        }
      })
      r.shadowMap.needsUpdate = false
      try {
        r.setRenderTarget(this.cube, this.face)
        r.render(this.scene, this.camera.children[this.face] as T.PerspectiveCamera)
      } finally {
        hidden.forEach(x => (x.visible = true))
        this.river.mesh.visible = oldVisible
        r.setRenderTarget(old)
        r.shadowMap.needsUpdate = shadow
      }
      this.face++
    } else {
      this.local = this.generator.fromCubemap(this.cube.texture, this.local)
      this.scene.environment = this.local.texture
      this.last.copy(p)
      this.stamp = performance.now()
      this.face = -1
    }
  }
  dispose() {
    this.scene.environment = this.skyMap
    this.local?.dispose()
    this.generator.dispose()
    this.cube.dispose()
  }
}
