import * as T from 'three'
import { asset, offset, rng, SEASONS } from '../data'
import type { Settings, Point } from '../data'
import type { WeatherSystem } from './atmosphere'
/** Instanced near-ground grass, clipped to the actual setbacks prepared by landscape.py. */
export class Meadow {
  private grass: T.Mesh
  private bladeGeometry: T.InstancedBufferGeometry
  private flowers = new T.Group()
  private leaves: T.InstancedMesh
  private petals: T.InstancedMesh
  private season = -1
  constructor(
    scene: T.Scene,
    weather: WeatherSystem,
    private settings: Settings,
    mask: T.Texture,
  ) {
    const rand = rng(632)
    const g = (this.bladeGeometry = new T.InstancedBufferGeometry())
    const verts: number[] = [],
      normals: number[] = [],
      seeds: number[] = []
    for (let j = 0; j < 5; j++) {
      let a = j * 2.4
      const x = Math.cos(a) * 0.039,
        z = Math.sin(a) * 0.039,
        tx = Math.cos(a - 1.52) * 0.018,
        tz = Math.sin(a - 1.52) * 0.018
      verts.push(x - tx, -0.006, z - tz, x + tx, -0.006, z + tz, x * 2.6, 0.067 + rand() * 0.073, z * 2.6)
      for (let i = 0; i < 3; i++) normals.push(x * 9, 0.91, z * 9)
    }
    for (let i = 0; i < 48000; i++) seeds.push(rand(), rand(), rand())
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    g.setAttribute('patchIndex', new T.InstancedBufferAttribute(new Float32Array(seeds), 3))
    const material = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide })
    material.customProgramCacheKey = () => 'ecnu-grass-2'
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, {
        lawnTex: { value: mask },
        ecTime: weather.uniforms.clock,
        ecSeason: weather.uniforms.season,
      })
      s.vertexShader =
        `
     uniform sampler2D lawnTex; uniform float ecTime,ecSeason;
     attribute vec3 patchIndex; varying vec3 hue;
    ` +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
     vec2 patchPlace=mod((patchIndex.xy-.5)*45.-cameraPosition.xz+22.5,45.)-22.5;
     vec2 xz=patchPlace+cameraPosition.xz;
     float present=step(.6,texture2D(lawnTex,xz/2048.+.5).r);
     float amount=present*(1.-smoothstep(13.,22.5,length(patchPlace)));
     float amp=amount*(.63+.71*patchIndex.z);
     vec3 transformed=vec3(xz.x,.001,xz.y)+position*amp;
     transformed.x+=position.y*.31*amp*sin(dot(xz,vec2(.71,.53))+ecTime*1.46);
     hue=mix(vec3(.102,.198,.031),vec3(.32,.49,.089),patchIndex.z);
     if(ecSeason>1.5)hue=mix(hue,vec3(.43,.364,.144),.59);
     if(ecSeason>2.5)hue=mix(hue,vec3(.38,.341,.25),.66);
     hue*=.83+position.y*2.65;
    `,
        )
      s.fragmentShader =
        'varying vec3 hue;\n' +
        s.fragmentShader
          .replace('#include <color_fragment>', 'diffuseColor.rgb=hue;')
          .replace(
            '#include <normal_fragment_begin>',
            '#include <normal_fragment_begin>\n if(!gl_FrontFacing)normal=-normal;',
          )
    }
    this.grass = new T.Mesh(g, material)
    this.grass.name = '近地草丛'
    this.grass.receiveShadow = true
    this.grass.frustumCulled = false
    scene.add(this.grass, this.flowers)
    const plant = new T.IcosahedronGeometry(1, 0)
    this.leaves = new T.InstancedMesh(plant, new T.MeshStandardMaterial({ roughness: 0.95 }), 4400)
    this.petals = new T.InstancedMesh(plant, new T.MeshStandardMaterial({ roughness: 0.84 }), 8300)
    this.leaves.count = 0
    this.petals.count = 0
    const dummy = new T.Object3D()
    const flower = (p: Point, r: number, y: number) => {
      const h = 0.72 * r + rand() * 0.12,
        a = rand() * 6.28
      dummy.position.set(p[0], y + h * 0.4, p[1])
      dummy.scale.set(r * 1.12, h, r * 0.92)
      dummy.rotation.y = a
      dummy.updateMatrix()
      this.leaves.setMatrixAt(this.leaves.count, dummy.matrix)
      this.leaves.setColorAt(
        this.leaves.count++,
        new T.Color().setHSL(0.222 + rand() * 0.073, 0.45 + rand() * 0.29, 0.11 + rand() * 0.077),
      )
      for (let j = 0; j < 2; j++) {
        const q = offset(p, j * 3.14 + a, r * 0.37, 0)
        dummy.position.set(q[0], y + h * 1.35, q[1])
        dummy.scale.setScalar(0.22 * r + rand() * 0.15 * r)
        dummy.rotation.x = rand()
        dummy.updateMatrix()
        this.petals.setMatrixAt(this.petals.count++, dummy.matrix)
        dummy.rotation.x = 0
      }
    }
    for (let i = 0; i < 2250; i++) {
      // The two lobes leave the north-end garden walk clear.
      const x = 2.2 + rand() * 17,
        z = (2 * rand() - 1) * 7.6
      if ((x * x) / 396 + (z * z) / 56 > 1 || Math.abs(z) < 2.4) continue
      let p = offset([1.6, -138.4], -0.69, z, x)
      if (p[0] > 18 || p[1] > -120) continue
      flower(p, 0.189 + rand() * 0.225, 0)
    }
    for (let j of [-1, 1])
      for (let d = 0; d < 3; d++) {
        for (let i = 0; i < 57; i++) {
          const p = offset([19, 659], -0.317, j * (4.34 + i * 0.203), 4.07 + (d - 1) * 0.41)
          flower(p, 0.182 + rand() * 0.057, 0.434)
        }
      }
    this.leaves.receiveShadow = true
    this.petals.receiveShadow = true
    this.flowers.add(this.leaves, this.petals)
    this.flowers.name = '文脉廊与校门花境'
  }
  static async create(scene: T.Scene, weather: WeatherSystem, settings: Settings) {
    const mask = await new T.TextureLoader().loadAsync(asset('textures/plantable.png'))
    mask.flipY = false
    mask.minFilter = T.NearestFilter
    mask.magFilter = T.NearestFilter
    mask.generateMipmaps = false
    return new Meadow(scene, weather, settings, mask)
  }
  update(cam: T.PerspectiveCamera) {
    const q = this.settings.quality,
      s = SEASONS.indexOf(this.settings.season),
      p = cam.position
    this.grass.visible = this.settings.trees && q > 0 && p.y < 14
    this.bladeGeometry.instanceCount = [0, 13500, 29000, 48000][q]
    this.flowers.visible =
      this.settings.trees &&
      p.y < 245 &&
      (Math.hypot(p.x - 8, p.z + 130) < 224 || Math.hypot(p.x - 19, p.z - 659) < 200)
    if (this.season !== s) {
      this.season = s
      this.petals.visible = s !== 3
      const rand = rng(439)
      const colors = [
        [0x936cb8, 0xaca1d4, 0xa35ca1, 0xf5c5d5],
        [0x736bd2, 0x7772dd, 0x9883db, 0xddb3e8],
        [0xff9b48, 0xffd07e, 0xcd7442, 0xa65b38],
        [0xbb857c],
      ][s]
      for (let i = 0; i < this.petals.count; i++)
        this.petals.setColorAt(
          i,
          new T.Color(colors[Math.floor(rand() * colors.length)]).multiplyScalar(0.7 + rand() * 0.37),
        )
      this.petals.instanceColor!.needsUpdate = true
    }
  }
}
