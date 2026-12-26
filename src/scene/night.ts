import * as T from 'three'
import type { Landscape } from '../data'
import { offset } from '../data'
import type { WeatherSystem } from './atmosphere'
export function lampEffects(scene: T.Scene, sky: WeatherSystem, d: Landscape) {
  const xyz: number[] = [],
    pools: number[] = [],
    values: number[] = [],
    ind: number[] = []
  for (let [x, z, a] of d.lamps) {
    const [u, v] = offset([x, z], a, 0, 1.51)
    xyz.push(u, 6.03, v)
    const k = pools.length / 3
    for (let [j, l] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pools.push(u + j * 6, 0.169, v + l * 6)
      values.push(j, l)
    }
    ind.push(k, k + 2, k + 1, k, k + 3, k + 2)
  }
  const pts = new T.BufferGeometry()
  pts.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const mat = new T.ShaderMaterial({
    uniforms: sky.uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `uniform float night; varying float power;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);
    float d=length(p.xyz); gl_PointSize=clamp(1720./d,3.,240.);power=night*(1.-smoothstep(450.,1550.,d));gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying float power;
   void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),3.)+1.6*smoothstep(.19,.0,d);
    gl_FragColor=vec4(1.,.77,.40,g*power);}`,
  })
  const glows = new T.Points(pts, mat)
  glows.renderOrder = 60
  scene.add(glows)
  const pav = new T.BufferGeometry()
  pav.setIndex(ind)
  pav.setAttribute('position', new T.Float32BufferAttribute(pools, 3))
  pav.setAttribute('uv', new T.Float32BufferAttribute(values, 2))
  const light = new T.Mesh(
    pav,
    new T.ShaderMaterial({
      uniforms: sky.uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float night;varying vec2 v;void main(){float a=1.-smoothstep(.04,1.,length(v));gl_FragColor=vec4(1.,.73,.34,.33*a*night);}`,
    }),
  )
  scene.add(light)
  return () => {
    glows.visible = light.visible = sky.night > 0.015
  }
}
