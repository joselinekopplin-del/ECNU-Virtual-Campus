import * as T from 'three'
import { SEASONS, clamp, mix, smooth, rng } from '../data'
import type { Settings } from '../data'
const skyV = `
varying vec3 vDir;
void main(){
 vDir=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
}`
const skyF = `
uniform vec3 zenith,horizon,sun,lightTint;
uniform float day,dusk,clouds,clock;
varying vec3 vDir;
float hash(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec2 v){
 vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main(){
 vec3 d=normalize(vDir);
 float l=clamp(d.y,0.,1.);
 vec3 grad=mix(horizon,zenith,pow(l,.43));
 float alignment=max(0.,dot(sun,d));
 vec3 solar=lightTint*(.075*pow(alignment,4.)+(.45+dusk)*pow(alignment,40.)+1.7*pow(alignment,430.)+15.*smoothstep(.99991,.999975,alignment))*day*(1.-clouds*.84);
 vec2 st=d.xz/max(.085,d.y+.10)*2.07+clock*.003;
 float layer=noise(st)*.53+noise(st*2.03)*.267+noise(st*4.13)*.135+noise(st*8.3)*.068;
 float cover=smoothstep(.71-clouds*.46,.87-clouds*.36,layer)*smoothstep(.025,.21,l);
 vec3 vapor=mix(vec3(.02,.026,.055),mix(vec3(.73,.78,.82),vec3(1.42,1.37,1.24),pow(alignment,3.)),day);
 vec3 rgb=mix(grad+solar,vapor,cover*.85);
 rgb+=pow(max(0.,hash(floor(d.xz/(l+.1)*780.))),540.)*(1.-day)*.9*smoothstep(.08,.52,l);
 gl_FragColor=vec4(rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export class WeatherSystem {
  sunLight = new T.DirectionalLight(0xfff3dc, 2.8)
  hemi = new T.HemisphereLight(0xdbebff, 0xa4a490, 1.85)
  fog = new T.FogExp2(0xdce3e1, 0.00059)
  uniforms = {
    sun: { value: new T.Vector3() },
    day: { value: 1 },
    night: { value: 0 },
    season: { value: 0 },
    dusk: { value: 0 },
    rain: { value: 0 },
    lightTint: { value: new T.Color() },
    zenith: { value: new T.Color() },
    horizon: { value: new T.Color() },
    clouds: { value: 0.25 },
    clock: { value: 0 },
  }
  private sky: T.Mesh
  private flakes: T.LineSegments
  private pmrem: T.PMREMGenerator
  private env?: T.WebGLRenderTarget
  private storedEnv = ''
  private prevKey = ''
  private shadowKey = ''
  private shadowTime = -10
  private baseFog = 0.0004
  private custom = new Set<T.MeshStandardMaterial>()
  constructor(
    public scene: T.Scene,
    public renderer: T.WebGLRenderer,
    public settings: Settings,
  ) {
    this.sky = new T.Mesh(
      new T.SphereGeometry(1, 32, 16),
      new T.ShaderMaterial({
        vertexShader: skyV,
        fragmentShader: skyF,
        uniforms: this.uniforms,
        side: T.BackSide,
        depthWrite: false,
        depthTest: true,
      }),
    )
    this.sky.frustumCulled = false
    this.sky.renderOrder = 998
    scene.add(this.sky, this.hemi, this.sunLight, this.sunLight.target)
    this.pmrem = new T.PMREMGenerator(renderer)
    this.sunLight.castShadow = true
    this.sunLight.shadow.normalBias = 0.069
    this.sunLight.shadow.bias = -0.00019
    this.sunLight.shadow.radius = 2.1
    scene.fog = this.fog
    const values: number[] = [],
      rand = rng(301)
    for (let i = 0; i < 5400; i++) {
      let x = rand() * 100 - 50,
        z = rand() * 100 - 50,
        y = rand() * 42
      values.push(x, y, z, x + 0.105, y - 0.68, z + 0.034)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3))
    this.flakes = new T.LineSegments(
      geometry,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `uniform float clock;void main(){
      vec3 p=position;
      float shift=floor(float(gl_VertexID)/2.)*.047;
      p.y=mod(p.y-clock*14.+shift,42.)-10.;
      p.x+=p.y*-.118;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
    }`,
        fragmentShader: `void main(){gl_FragColor=vec4(.75,.84,.90,.28);}`,
      }),
    )
    this.flakes.frustumCulled = false
    scene.add(this.flakes)
    this.refresh(true)
  }
  get night() {
    return this.uniforms.night.value
  }
  private sync(m: T.MeshStandardMaterial) {
    if (!m.userData.baseGlow) m.userData.baseGlow = [m.emissive.getHex(), m.emissiveIntensity]
    const [color, strength] = m.userData.baseGlow
    const lamp = !!m.userData.lamp
    if (m.userData.window && !lamp && !m.map && !m.transparent) {
      m.envMapIntensity = 1.46
      m.roughness = Math.min(0.208, m.roughness)
    }
    m.emissive.setHex(color).multiplyScalar(strength * (1 - this.night))
    const c = new T.Color(lamp ? 0xffdf9b : 0xffd795).multiplyScalar((lamp ? 2.7 : 0.37) * this.night)
    m.emissive.add(c)
    m.emissiveIntensity = 1
  }
  include(root: T.Object3D) {
    root.traverse(obj => {
      const mesh = obj as T.Mesh
      if (!mesh.isMesh) return
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if ((m.userData.window || m.userData.lamp) && m instanceof T.MeshStandardMaterial) {
          this.custom.add(m)
          this.sync(m)
        }
      }
    })
  }
  release(root: T.Object3D) {
    root.traverse(o => {
      if (o instanceof T.Mesh)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) this.custom.delete(m)
    })
  }
  refresh(force = false) {
    const s = this.settings,
      u = this.uniforms
    const key = [s.hour, s.weather, s.season, s.quality, s.shadows].join('/')
    if (!force && this.prevKey === key) return
    this.prevKey = key
    const season = SEASONS.indexOf(s.season)
    const theta = ((s.hour - 12) * Math.PI) / 12,
      lat = (31.033 * Math.PI) / 180,
      dec = [0.112, 0.39, -0.087, -0.375][season]
    const sy = Math.cos(lat) * Math.cos(dec) * Math.cos(theta) + Math.sin(lat) * Math.sin(dec)
    const az = Math.atan2(-Math.sin(theta), Math.sin(lat) * Math.cos(theta) - Math.cos(lat) * Math.tan(dec))
    u.sun.value
      .set(Math.sin(az) * Math.sqrt(1 - sy * sy), sy, Math.cos(az) * Math.sqrt(1 - sy * sy))
      .normalize()
    const dusk = Math.exp(-Math.pow((sy - 0.064) / 0.191, 2)),
      day = smooth((sy + 0.186) / 0.33)
    const cloud = { 晴天: 0.17, 多云: 0.57, 阴天: 0.96, 雾天: 0.81, 小雨: 1 }[s.weather]
    const haze = s.weather === '雾天' ? 1 : s.weather === '小雨' ? 0.49 : 0
    u.day.value = day
    u.night.value = 1 - smooth((sy + 0.117) / 0.21)
    u.clouds.value = cloud
    u.season.value = season
    u.dusk.value = dusk
    u.rain.value = s.weather === '小雨' ? 1 : 0
    const sunset = dusk * (1 - cloud * 0.76)
    const horizon = new T.Color(0xb7d4ef)
      .lerp(new T.Color(0xc1c9ce), cloud)
      .lerp(new T.Color(0xffb380), sunset)
    const upper = new T.Color(0x3172bd)
      .lerp(new T.Color(0x91a2b0), cloud)
      .lerp(new T.Color(0x777fa6), sunset)
    u.horizon.value.set(0x253355).lerp(horizon, day).multiplyScalar(1.14)
    u.zenith.value.set(0x071330).lerp(upper, day)
    u.lightTint.value.set(0xfff3dc).lerp(new T.Color(0xff9c62), sunset * 0.98)
    this.fog.color.copy(u.horizon.value).lerp(new T.Color(0xebd7c0), sunset * 0.25)
    this.baseFog = (0.000345 + cloud * 0.00025 + haze * 0.00245) * (season === 3 ? 1.09 : 1)
    this.sunLight.color.copy(u.lightTint.value).lerp(new T.Color(0xc0d7ff), 1 - day)
    this.sunLight.intensity =
      (0.34 * (1 - day) + (3.15 + Math.max(0, sy) * 0.74) * day * (1 - 0.31 * dusk)) *
      (1 - 0.91 * cloud * cloud)
    this.hemi.color
      .set(0xe3efff)
      .lerp(new T.Color(0xffd2b9), sunset * 0.32)
      .lerp(new T.Color(0x91afe9), 1 - day)
    this.hemi.groundColor.set(0xb7aa94).lerp(new T.Color(0x6b758f), 1 - day)
    this.hemi.intensity = mix(0.424, 1.18 + cloud * 0.58, day)
    this.renderer.toneMappingExposure = mix(1.13, 0.965, day)
    this.flakes.visible = u.rain.value > 0
    this.scene.environmentIntensity = 0.244 * day + 0.105
    const envKey = [Math.round(s.hour), s.weather, s.season].join('-')
    if (force || this.storedEnv !== envKey) {
      this.storedEnv = envKey
      const reflection = new T.Scene()
      const copy = this.sky.clone()
      reflection.add(copy)
      const old = this.env
      this.env = this.pmrem.fromScene(reflection, 0.028, 0.2, 1200)
      this.scene.environment = this.env.texture
      old?.dispose()
    }
    for (const m of this.custom) this.sync(m)
    this.renderer.shadowMap.enabled = true
    this.sunLight.shadow.intensity = s.shadows ? 0.9 : 0
    this.invalidate()
  }
  invalidate() {
    this.shadowKey = ''
  }
  update(camera: T.PerspectiveCamera, clock: number, center: [number, number]) {
    this.refresh()
    this.uniforms.clock.value = clock
    // Keep the entire plan legible from a steep overhead camera in clear weather.
    const heightFactor = Math.min(1, 820 / Math.max(camera.position.y, 1))
    this.fog.density =
      this.baseFog * (this.settings.weather === '雾天' ? Math.max(0.34, heightFactor) : heightFactor)
    const light = this.sunLight,
      quality = this.settings.quality
    const res = [1024, 2048, 3072, 4096][quality]
    const dir = this.uniforms.sun.value.clone()
    const h = camera.position.y,
      r = Math.round(clamp(155 + h * 1.64, 145, 1160) / 40) * 40
    const step = Math.max(9, Math.round(r * 0.18))
    const viewHeight = clamp(h / 150)
    const px = Math.round(mix(camera.position.x, center[0], viewHeight) / step) * step,
      pz = Math.round(mix(camera.position.z, center[1], viewHeight) / step) * step
    if (
      this.settings.shadows &&
      quality > 0 &&
      h < 110 &&
      clock - this.shadowTime > [1, 0.26, 0.125, 0.08][quality]
    ) {
      this.shadowTime = clock
      this.renderer.shadowMap.needsUpdate = true
    }
    const stamp = [res, r, px, pz, this.prevKey].join(',')
    if (stamp !== this.shadowKey) {
      this.shadowKey = stamp
      if (dir.y < 0) {
        dir.negate()
        dir.y = Math.max(0.34, dir.y)
      }
      dir.y = Math.max(0.145, dir.y)
      dir.normalize()
      light.target.position.set(px, 0, pz)
      light.position.copy(light.target.position).addScaledVector(dir, 1800)
      light.target.updateMatrixWorld()
      const shadow = light.shadow
      if (shadow.mapSize.x !== res) {
        shadow.mapSize.set(res, res)
        shadow.map?.dispose()
        shadow.map = null
      }
      const cam = shadow.camera
      cam.near = 5
      cam.far = 3650
      cam.left = -r
      cam.right = r
      cam.top = r
      cam.bottom = -r
      cam.updateProjectionMatrix()
      shadow.normalBias = r > 500 ? 0.22 : 0.075
      shadow.bias = -0.000025
      this.renderer.shadowMap.needsUpdate = this.settings.shadows || !shadow.map
    }
  }
  dispose() {
    this.env?.dispose()
    this.pmrem.dispose()
  }
}
