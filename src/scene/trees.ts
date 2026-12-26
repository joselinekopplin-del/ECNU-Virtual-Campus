import * as T from 'three'
import { asset, rng } from '../data'
import type { Settings, Tree } from '../data'
import type { WeatherSystem } from './atmosphere'
export function treeForm(detail: number) {
  const random = rng(319 + detail)
  const pos: number[] = [],
    uv: number[] = [],
    normal: number[] = [],
    kind: number[] = [],
    indices: number[] = []
  function push(p: T.Vector3, n: T.Vector3, u: number, v: number, l: number, light: number) {
    pos.push(p.x, p.y, p.z)
    normal.push(n.x, n.y, n.z)
    uv.push(u, v)
    kind.push(l, light)
  }
  function branch(p: T.Vector3, q: T.Vector3, r: number, h: number, s: number) {
    const axis = q.clone().sub(p).normalize()
    const u = axis
        .clone()
        .cross(new T.Vector3(1, 0, 0))
        .normalize(),
      v = axis.clone().cross(u)
    const base = pos.length / 3
    for (let i = 0; i < s; i++) {
      const a = (i / s) * Math.PI * 2,
        n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      push(p.clone().addScaledVector(n, r), n, 0, 0, -1, 0.93)
      push(q.clone().addScaledVector(n, h), n, 1, 1, -1, 0.72)
      let j = base + 2 * i,
        next = base + 2 * ((i + 1) % s)
      indices.push(j, next, next + 1, j, next + 1, j + 1)
    }
  }
  if (detail > 0) {
    const high = detail === 2,
      R = () => random(),
      axisY = new T.Vector3(0, 1, 0)
    const at = (r: number, y: number, a: number) => new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))
    const stem = (k: number) => new T.Vector3(0.015 * Math.sin(k * 8), k, 0.018 * Math.sin(k * 6))
    const spray = (anchor: T.Vector3, direction: T.Vector3, span: number, roll: number, shade: number) => {
      const d = direction.clone().normalize()
      const u = d.clone().cross(axisY).normalize().applyAxisAngle(d, roll)
      const v = d.clone().cross(u).normalize()
      const width = span * (0.865 + R() * 0.37)
      const start = pos.length / 3
      const rows = high ? 2 : 1
      for (let j = 0; j <= rows; j++) {
        let t = j / rows
        const center = anchor
          .clone()
          .addScaledVector(d, span * t)
          .addScaledVector(v, span * 0.14 * (4 * t * (1 - t)))
        for (let side of [-1, 1]) {
          const p = center.clone().addScaledVector(u, side * width * 0.5)
          const norm = new T.Vector3(p.x * 1.28, 0.215 + (p.y - 0.58) * 1.1, p.z * 1.28)
            .addScaledVector(v, 0.15)
            .normalize()
          push(
            p,
            norm,
            (side + 1) / 2,
            t,
            Math.abs(anchor.x * 3.07 + anchor.y * 1.57),
            shade * (0.86 + t * 0.25),
          )
        }
        if (j) {
          let k = start + j * 2
          indices.push(k - 2, k - 1, k, k - 1, k + 1, k)
        }
      }
    }
    for (let j = 0; j < 5; j++) {
      const y = 0.142 * j
      branch(stem(y - 0.007), stem(y + 0.147), 0.022 - j * 0.0037, 0.0188 - j * 0.0037, high ? 9 : 5)
    }
    const count = high ? 11 : 8
    for (let i = 0; i < count; i++) {
      const a = (i + 0.28) * 2.3999,
        h = (i + 0.43) / count,
        rot = a + R() * 0.51 - 0.23
      const low = 0.236 + h * 0.341 + R() * 0.043
      const r = 0.314 * Math.sqrt(Math.max(0.1, 1 - (h + 0.04) ** 2)) * (0.83 + 0.23 * R())
      const p = stem(low),
        mid = at(r * 0.51, low + 0.138 + R() * 0.058, a),
        tip = at(r, 0.436 + h * 0.37 + R() * 0.047, rot)
      branch(p, mid, 0.0128 - h * 0.006, 0.0076 - h * 0.003, high ? 5 : 3)
      branch(mid, tip, 0.0078 - h * 0.003, 0.0034, high ? 4 : 3)
      const count2 = high ? 5 : 3
      for (let j = 0; j < count2; j++) {
        const a2 = a + (j % 2 ? 1 : -1) * (0.39 + R() * 0.82),
          i2 = j / count2
        const joint = mid.clone().lerp(tip, i2)
        const end = joint.clone().add(at(0.103 + R() * 0.064, 0.028 + R() * 0.13, a2))
        if (high) branch(joint, end, 0.0051, 0.0017, 3)
        const count3 = high ? 4 : 3
        for (let k = 0; k < count3; k++) {
          const phi = a2 + ((k + 0.5) / count3 - 0.5) * 3.14 + R() * 0.37
          const up = 0.88 * (k / count3) + R() * 0.51 - 0.39 + h * 0.39
          const dir = at(1, up, phi)
          const base = high ? joint.clone().lerp(end, 0.28 + (k / count3) * 0.84) : joint
          spray(
            base,
            dir,
            (high ? 0.188 : 0.347) * (0.84 + R() * 0.56),
            -1.02 + R() * 2.45,
            (0.57 + h * 0.53) * (0.76 + R() * 0.42),
          )
        }
      }
    }
    for (let i = 0; i < (high ? 25 : 13); i++) {
      let a = i * 2.399
      spray(
        stem(0.621 + R() * 0.091),
        at(0.42 + R() * 0.38, 1.1, a),
        0.255 + R() * 0.1,
        R() * 2.11,
        0.87 + R() * 0.28,
      )
    }
  } else {
    const trunk = new T.Vector3(0.011, 0.55, -0.016)
    branch(new T.Vector3(0, -0.01, 0), trunk, 0.025, 0.0126, detail === 2 ? 9 : 5)
    const num = detail === 2 ? 10 : detail === 1 ? 6 : 3
    for (let i = 0; i < num; i++) {
      const a = i * 2.398,
        y = 0.24 + random() * 0.26
      let c = new T.Vector3(0.01, y, -0.009),
        p = new T.Vector3(0.137 * Math.cos(a), y + 0.121, 0.137 * Math.sin(a))
      let q = new T.Vector3(0.248 * Math.cos(a), y + 0.305, 0.248 * Math.sin(a))
      branch(c, p, 0.014, 0.0094, detail === 2 ? 6 : 3)
      if (detail) branch(p, q, 0.0087, 0.0037, 4)
      if (detail === 2) {
        branch(
          p,
          new T.Vector3(Math.cos(a + 0.55) * 0.27, q.y - 0.081, Math.sin(a + 0.55) * 0.27),
          0.006,
          0.0025,
          4,
        )
        branch(
          q,
          new T.Vector3(Math.cos(a - 0.29) * 0.32, q.y + 0.102, Math.sin(a - 0.29) * 0.32),
          0.0039,
          0.0014,
          3,
        )
      }
    }
    // Overlapping non-coplanar leaf clusters. The same crown is deformed by the species and seed in the vertex shader.
    const count = [23, 57, 173][detail]
    for (let i = 0; i < count; i++) {
      const h = (i + 0.5) / count,
        theta = i * 2.39996 + random() * 0.51
      const y = 0.332 + 0.56 * h + (random() - 0.5) * 0.162
      const rad = (0.71 + 0.47 * random()) * Math.sqrt(1 - (2 * h - 1) ** 2) * (0.35 + detail * 0.015)
      const inside = i % 6 === 4
      const lobe = 0.85 + 0.23 * Math.sin(theta * 3.0 + 0.27) + 0.11 * Math.cos(theta * 5.0 - 1.8)
      const c = new T.Vector3(
        Math.sin(theta) * rad * (inside ? 0.38 : lobe),
        y + 0.033 * lobe,
        Math.cos(theta) * rad * (inside ? 0.38 : lobe),
      )
      const n = new T.Vector3(Math.sin(theta), h * 2.6 - 1.1, Math.cos(theta)).normalize()
      if (inside) n.set(random() - 0.5, 0.9, random() - 0.5).normalize()
      const u = new T.Vector3(Math.cos(theta), 0, -Math.sin(theta))
      const v = n.clone().cross(u).normalize()
      const w = [0.585, 0.392, 0.243][detail] * (0.85 + 0.31 * random()),
        depth = w * (0.72 + random() * 0.4)
      const k = pos.length / 3,
        occ = (0.48 + h * 0.53) * (inside ? 0.78 : 1) * (0.88 + random() * 0.25)
      for (const [dx, dz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        let p = c
          .clone()
          .addScaledVector(u, dx * w * 0.5)
          .addScaledVector(v, dz * depth * 0.5)
        let norm = new T.Vector3(p.x, 0.3 + (p.y - 0.68) * 1.8, p.z).normalize()
        push(p, norm, (dx + 1) / 2, (dz + 1) / 2, i / count, occ)
      }
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('twig', new T.Float32BufferAttribute(kind, 2))
  return g
}
const vary = `
varying float isLeaf;
varying float survival;
varying vec3 treeColour;
varying vec2 leafUv;
uniform float season;
uniform float clock;
`
const modify = `
 float species=instanceColor.x,seed=instanceColor.y;
 vec3 transformed=vec3(position);
 isLeaf=twig.x<0.?0.:1.;
 survival=1.;
 leafUv=uv;
 vec3 bark=vec3(.138,.095,.061);
 if(species>4.5){
   transformed.y=transformed.y*1.22-.401;
   transformed.xz*=1.15;
   if(isLeaf<.5)transformed=vec3(0.);
 }
 if(species>2.5&&species<3.5){
   transformed.xz*=max(.23,1.485-transformed.y*1.225);
   transformed.y=transformed.y*1.125-.082;
 }
 if(species>3.5&&species<4.5){transformed.y=transformed.y*.91+.068;transformed.xz*=1.08;}
 if(species<1.5){transformed.xz*=1.+.16*sin(11.*position.y+seed*4.);transformed.y*=.93;}
 if(species>1.5&&species<2.5){transformed.xz*=1.14;transformed.y=.92*transformed.y;}
 transformed.xz+=vec2(sin(seed*17.+position.y*8.),cos(position.x*11.+seed*11.))*.068*transformed.y;
 transformed.xz+=vec2(seed-.51,cos(15.*seed)*.5)*transformed.y*.059;
 float gust=clock*1.32+instanceMatrix[3].x*.153+instanceMatrix[3].z*.052;
 transformed.xz+=vec2(sin(gust+position.y*2.),cos(gust*.72+position.x))*pow(max(transformed.y,0.),2.)*.0061;
 if(isLeaf>.5)transformed.y+=.0035*sin(gust*2.41+twig.x*31.+position.z*7.);
 vec3 green=mix(vec3(.072,.178,.052),vec3(.249,.373,.103),seed);
 if(species<.5)green=mix(vec3(.106,.239,.051),vec3(.264,.356,.093),seed);
 if(species>2.5&&species<3.5)green=mix(vec3(.044,.12,.049),vec3(.138,.286,.087),seed);
 if(species>4.5)green*=.81;
 if(season<.5){
  green=mix(green,vec3(.193,.315,.082),.12);
  if(species>1.5&&species<2.5)green=mix(vec3(1.,.6,.65),vec3(.99,.831,.829),seed);
  if(species>4.5&&seed<.22)green=vec3(.64,.117,.21);
 }else if(season<1.5){
  green*=vec3(.72,.88,1.05);
 }else if(season<2.5){
  if(species<2.5||species>3.5&&species<4.5)
    green=mix(green,mix(vec3(.55,.099,.04),vec3(.89,.57,.072),seed),.77*step(.13,seed));
  if(species>2.5&&species<3.5)green=mix(green,vec3(.71,.264,.063),seed);
  if(species>3.5&&species<4.5)green=mix(vec3(.69,.311,.041),vec3(1.,.786,.083),seed);
 }else{
   green=mix(green,vec3(.29,.277,.182),.46);
   if(species<2.5||species>3.5&&species<4.5)survival=(fract(seed*71.+twig.x*13.5)<.105&&seed>.24)?1.:0.;
 }
 treeColour=mix(bark,green,isLeaf)*twig.y;
`
function patch(
  shader: T.WebGLProgramParametersWithUniforms,
  tex: T.Texture,
  sky: WeatherSystem,
  depth = false,
) {
  Object.assign(shader.uniforms, {
    clock: sky.uniforms.clock,
    season: sky.uniforms.season,
    foliage: { value: tex },
  })
  shader.vertexShader =
    'attribute vec2 twig;\n' + vary + shader.vertexShader.replace('#include <begin_vertex>', modify)
  shader.fragmentShader = 'uniform sampler2D foliage;\n' + vary + shader.fragmentShader
  const cut = `
 vec4 leaves=texture2D(foliage,leafUv);
 if(isLeaf>.5&&(leaves.a<.30||survival<.5))discard;
 `
  if (depth) shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', cut)
  else {
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', '')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        cut +
          `
    diffuseColor.rgb=treeColour*(isLeaf>.5?mix(.18,1.37,leaves.r):1.);
  `,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
   if(isLeaf>.5&&!gl_FrontFacing)normal=-normal;`,
      )
  }
}
export class Grove {
  meshes: T.InstancedMesh[] = []
  last = new T.Vector3(9999, 9999, 9999)
  private quality = -1
  private look = new T.Vector3()
  constructor(
    public data: Tree[],
    public scene: T.Scene,
    public sky: WeatherSystem,
    public settings: Settings,
    leaves: T.Texture,
    shoot: T.Texture,
  ) {
    for (let level = 0; level < 3; level++) {
      const tex = level > 0 ? shoot : leaves
      const m = new T.MeshStandardMaterial({ roughness: 0.94, side: T.DoubleSide, alphaToCoverage: true })
      m.onBeforeCompile = s => patch(s, tex, sky)
      m.customProgramCacheKey = () => 'foliage-v5'
      m.shadowSide = T.DoubleSide
      const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
      d.onBeforeCompile = s => patch(s, tex, sky, true)
      d.customProgramCacheKey = () => 'canopy-depth-v5'
      const mesh = new T.InstancedMesh(treeForm(level), m, data.length)
      mesh.name = '行道树及岸边植被 ' + level
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.count = 0
      mesh.customDepthMaterial = d
      mesh.setColorAt(0, new T.Color(1, 0.5, 0))
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.meshes.push(mesh)
      scene.add(mesh)
    }
  }
  static async create(t: Tree[], s: T.Scene, w: WeatherSystem, c: Settings) {
    const loader = new T.TextureLoader()
    const [tex, shoot] = await Promise.all(
      ['canopy', 'shoot'].map(n => loader.loadAsync(asset('textures/' + n + '.webp'))),
    )
    tex.colorSpace = shoot.colorSpace = T.NoColorSpace
    return new Grove(t, s, w, c, tex, shoot)
  }
  update(cam: T.PerspectiveCamera) {
    const q = this.settings.quality,
      quality = q + (this.settings.trees ? 0 : 10)
    const forwards = cam.getWorldDirection(new T.Vector3())
    if (
      this.last.distanceToSquared(cam.position) < (cam.position.y < 30 ? 7 : 35) ** 2 &&
      this.quality === quality &&
      forwards.dot(this.look) > 0.973
    )
      return
    this.look.copy(forwards)
    this.quality = quality
    const item = new T.Object3D(),
      p = cam.position,
      c = new T.Color()
    for (const m of this.meshes) {
      m.count = 0
      m.visible = this.settings.trees
    }
    if (!this.settings.trees) {
      this.last.copy(cam.position)
      this.sky.invalidate()
      return
    }
    const high = [14, 35, 57, 78][q],
      mid = [63, 122, 162, 234][q],
      far = [760, 1170, 1710, 2150][q]
    for (let [x, z, h, w, type, seed] of this.data) {
      let d = Math.hypot(x - p.x, z - p.z, p.y - h * 0.5)
      if (
        p.y < 185 &&
        d > 95 &&
        (x - p.x) * forwards.x + (z - p.z) * forwards.z + (h * 0.5 - p.y) * forwards.y <
          Math.max(0.035, 0.41 - (cam.aspect - 1.55) * 0.29) * d - 33
      )
        continue
      if (type === 5 && d > [115, 230, 430, 740][q]) continue
      if (q === 0 && d > 120 && seed < 0.27) continue
      if (d > far && p.y < 550) continue
      const m = this.meshes[d < high ? 2 : d < mid ? 1 : 0]
      item.position.set(x, 0, z)
      item.scale.set(w, h, w * (0.907 + 0.19 * seed))
      item.rotation.y = seed * 11.5
      item.updateMatrix()
      m.setMatrixAt(m.count, item.matrix)
      c.setRGB(type, seed, h)
      m.setColorAt(m.count++, c)
    }
    for (let m of this.meshes) {
      m.instanceMatrix.needsUpdate = true
      m.instanceColor!.needsUpdate = true
      m.castShadow = q > 0 || m === this.meshes[2]
    }
    this.last.copy(p)
    this.sky.invalidate()
  }
}
