import * as T from 'three'
import { Water } from 'three/examples/jsm/objects/Water.js'
import type { Settings, Poly } from '../data'
import { WeatherSystem } from './atmosphere'
export class River {
  mesh: Water
  private count = 0
  private first = true
  private last = -20
  constructor(
    public settings: Settings,
    public sky: WeatherSystem,
    water: Poly[],
  ) {
    // The surface lies 95 cm below the cut banks. Only the surveyed channels are open in the ground mesh.
    const wave = new T.ShapeGeometry(
      water.map(poly => {
        const loop = (ring: Poly[0]) => ring.map(([x, z]) => new T.Vector2(x, -z))
        const g = new T.Shape(loop(poly[0]))
        g.holes = poly.slice(1).map(r => new T.Path(loop(r)))
        return g
      }),
    )
    this.mesh = new Water(wave, {
      textureWidth: 768,
      textureHeight: 512,
      waterColor: 0x5a8177,
      sunDirection: sky.uniforms.sun.value,
      fog: true,
    })
    const m = this.mesh
    m.rotation.x = -Math.PI / 2
    m.position.y = -0.95
    m.name = '樱桃河 · 河网水面'
    m.renderOrder = 40
    const mat = m.material as T.ShaderMaterial
    const u = mat.uniforms
    Object.assign(u, {
      time: sky.uniforms.clock,
      clarity: { value: 0 },
      sun: sky.uniforms.sun,
      horizon: sky.uniforms.horizon,
      zenith: sky.uniforms.zenith,
      day: sky.uniforms.day,
      rain: sky.uniforms.rain,
      dusk: sky.uniforms.dusk,
    })
    mat.vertexShader = `
  uniform mat4 textureMatrix;
  varying vec4 vMirror;
  varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main(){
     vec4 world=modelMatrix*vec4(position,1.);
     vWorld=world.xyz;vMirror=textureMatrix*world;
     vec4 mvPosition=viewMatrix*world;
     gl_Position=projectionMatrix*mvPosition;
     #include <fog_vertex>
  }`
    mat.fragmentShader = `
  uniform sampler2D mirrorSampler;
  uniform float time,day,dusk,clarity,rain;
  uniform vec3 sun,horizon,zenith;
  varying vec4 vMirror;
  varying vec3 vWorld;
  #include <common>
  #include <fog_pars_fragment>
  float hash(vec2 q){
   vec3 v=fract(q.xyx*vec3(.103,.107,.105));v+=dot(v,v.yzx+19.21);
   return fract((v.x+v.y)*v.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
  }
  void main(){
   vec3 v=normalize(cameraPosition-vWorld);
   float len=distance(cameraPosition,vWorld);
   vec2 q=vWorld.xz;
   float t=time*.36;
   vec2 wave=vec2(noise(q*vec2(.92,2.8)+vec2(t,.33*t)),noise(q*vec2(2.2,1.3)-vec2(.5*t,t)))-.5;
   wave+=.38*(vec2(noise(q*vec2(3.6,10.)-t),noise(q*vec2(9.,6.)+t))-.5)*(1.-smoothstep(70.,340.,len));
   wave+=.26*vec2(sin(q.x*.94+q.y*1.3+t*.5),cos(q.y*1.04+q.x*.63-t));
   wave*=mix(.062,.16,rain)*(1.-.68*smoothstep(140.,620.,len));
   vec3 n=normalize(vec3(wave.x,1.,wave.y));
   vec3 reflected=reflect(-v,n);
   float fres=pow(1.-max(0.,dot(v,n)),3.5);
   vec3 sky=mix(horizon,zenith,clamp(reflected.y,0.,1.));
   vec2 uv=vMirror.xy/max(1e-5,vMirror.w)+wave*.47;
   vec3 scene=texture2D(mirrorSampler,clamp(uv,.004,.996)).rgb;
   sky=mix(sky,scene,clarity);
   float pattern=noise(q*.021+wave*2.);
   vec3 water=mix(vec3(.006,.021,.033),mix(vec3(.081,.215,.166),vec3(.117,.251,.193),pattern),day);
   vec3 col=mix(water,sky,.205+.61*fres);
   float spec=pow(max(0.,dot(reflected,sun)),430.);
   col+=vec3(1.,.82,.54)*spec*day*1.55;
   col+=(wave.x+wave.y)*.44*day;
   gl_FragColor=vec4(max(col,vec3(.002)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`
    const render = m.onBeforeRender.bind(m)
    m.onBeforeRender = (r, scene, cam, g, mat, group) => {
      const high = this.settings.quality
      const draw = high > 0 && (this.first || cam.position.y < [0, 76, 145, 240][high])
      this.first = false
      u.clarity.value = draw ? 0.84 : 0
      if (!draw) {
        this.last = -20
        return
      }
      const now = this.sky.uniforms.clock.value
      if (now - this.last < 0.2 && ++this.count % [8, 5, 3, 2][high]) return
      this.last = now
      const save = r.shadowMap.needsUpdate
      r.shadowMap.needsUpdate = false
      render(r, scene, cam, g, mat, group)
      r.shadowMap.needsUpdate = save
    }
  }
}
