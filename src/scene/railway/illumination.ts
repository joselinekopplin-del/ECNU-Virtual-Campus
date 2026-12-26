import * as T from 'three'
import { LOW_Y, PORTAL, SOFFIT, passages } from './plan'
import type { XZ } from '../bridges/alignment'

/** Limited, analytical light spill on the floor and inner retaining walls.
 * Uses the brightness of the visible overhead fittings, including in the water pass.
 * No point lights are added to the full campus lighting loop. */
export function tunnelLighting(group: T.Group): void {
  const source = group.children.find(
    x => (x as T.Mesh<T.BufferGeometry, T.Material>).material?.userData?.lamp,
  ) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined
  if (!source) return
  const positions: number[] = [],
    local: number[] = [],
    faces: number[] = []
  for (const p of passages) {
    const { centerS: s, half: w } = p
    const q = PORTAL - 0.095,
      z = w - 0.078
    const quad = (a: XZ, b: XZ) => {
      const offset = positions.length / 3
      for (const [u, pair] of [
        [-q, a],
        [-q, b],
        [q, b],
        [q, a],
      ] as const) {
        positions.push(...p.axis.toWorld([s + u, pair[1], pair[0]]))
        local.push(u, pair[0], w, (pair[1] - LOW_Y) / (SOFFIT - LOW_Y))
      }
      faces.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
    }
    quad([-z, LOW_Y + 0.026], [z, LOW_Y + 0.026])
    for (const side of [-1, 1]) quad([z * side, LOW_Y + 0.03], [z * side, SOFFIT - 0.08])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('relative', new T.Float32BufferAttribute(local, 4))
  g.setIndex(faces)
  const m = new T.ShaderMaterial({
    name: '桥洞间接光',
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
    uniforms: { power: { value: 0 } },
    vertexShader: `
      attribute vec4 relative;
      varying vec4 p;
      void main() {
        p = relative;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 p;
      uniform float power;
      void main() {
        vec2 off = abs(p.xy) - vec2(1.568, p.z * .59);
        float intensity = 1. / (1. + .28 * dot(off,off));
        float ends = 1. - smoothstep(2.57,3.57,abs(p.x));
        float ceiling = 1. - smoothstep(.85,.976,p.w);
        float edge = 1. - .56 * smoothstep(p.z - .76,p.z - .083,abs(p.y));
        float spill = ends * ceiling * intensity * (edge + .78 * p.w);
        gl_FragColor = vec4(.945,.763,.447, .28 * spill * power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.name = '桥下灯具的局部照明'
  mesh.onBeforeRender = () => {
    m.uniforms.power.value = Math.min(
      1,
      (source.material.emissive.r * source.material.emissiveIntensity) / 2.7,
    )
  }
  group.add(mesh)
  group.userData.triangles += faces.length / 3
}
