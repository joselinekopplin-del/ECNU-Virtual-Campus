import * as T from 'three'
import { clamp, mix, distance, offset } from '../data'
import type { Point, Poly, Place, Data } from '../data'
import type { Route } from '../route'
import { sample } from '../route'
import type { Spatial } from '../spatial'
import { disposeObject } from './models'
import { getLandmarkFootprints } from './landmarks/plan'
import { plan as adminPlan } from './administration/plan'
function footprint(r: Poly, h: number) {
  const ring = (v: Point[]) => v.map(p => new T.Vector2(p[0], -p[1]))
  const shape = new T.Shape(ring(r[0]))
  shape.holes = r.slice(1).map(v => new T.Path(ring(v)))
  const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, steps: 1 })
  g.rotateX(-Math.PI / 2)
  return g
}
const pickMat = new T.MeshBasicMaterial({ side: T.DoubleSide })
export class Picking {
  private meshes: T.Mesh[] = []
  private ray = new T.Raycaster()
  private groups = new Map<string, T.Mesh[]>()
  private outline = new T.Group()
  private current?: string
  private line = new T.LineBasicMaterial({
    color: 0xffdaae,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    toneMapped: false,
  })
  private light = new T.MeshBasicMaterial({
    color: 0xffc29a,
    transparent: true,
    opacity: 0.118,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    toneMapped: false,
  })
  constructor(
    public scene: T.Scene,
    public data: Data,
  ) {
    scene.add(this.outline)
    for (let p of data.places) {
      if (p.profile === 'landscape') continue
      const all: T.Mesh[] = []
      let shapes = (p.solids || p.rings).map(poly => ({ poly, top: p.height }))
      if (p.profile === 'library') {
        const parts = getLandmarkFootprints('library', {
          center: p.center,
          angle: p.angle,
          rings: p.rings.map(r => r[0]),
          height: p.height,
          lod: 0,
        })
        shapes = parts.map((r, i) => ({ poly: [r as Point[]], top: [21, 10.3, 52, 3.2][i] }))
      } else if (p.profile === 'admin') {
        const { tower, wing } = adminPlan(p)
        shapes = [
          { poly: [tower], top: 47.2 },
          { poly: [wing], top: 13.5 },
        ]
      } else if (p.profile === 'greenchem')
        shapes = p.rings.map((poly, i) => ({ poly, top: i === 2 ? 13.8 : p.height }))
      for (let { poly, top } of shapes) {
        const obj = new T.Mesh(footprint(poly, Math.max(0.34, top)), pickMat)
        obj.userData.place = p
        obj.updateMatrixWorld()
        all.push(obj)
      }
      if (p.category === '校门') {
        let w = p.id === 'southgate' ? 73 : p.id === 'westgate' ? 24 : 18
        const g = new T.BoxGeometry(w, p.height, 3.3)
        const c = offset(p.center, p.angle, 0, p.id === 'westgate' ? -65 : 0)
        g.rotateY(-p.angle)
        g.translate(c[0], p.height / 2, c[1])
        const mesh = new T.Mesh(g, pickMat)
        mesh.userData.place = p
        all.push(mesh)
      }
      this.groups.set(p.id, all)
      this.meshes.push(...all)
    }
  }
  hit(camera: T.PerspectiveCamera, x: number, y: number): Place | undefined {
    this.ray.setFromCamera(new T.Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight), camera)
    return this.ray.intersectObjects(this.meshes, false)[0]?.object.userData.place
  }
  highlight(place?: Place) {
    if (this.current === place?.id) return
    this.current = place?.id
    for (let m of this.outline.children) if (m instanceof T.LineSegments) m.geometry.dispose()
    this.outline.clear()
    if (!place) return
    for (let src of this.groups.get(place.id) || []) {
      const edges = new T.EdgesGeometry(src.geometry, 9)
      let glow = new T.LineSegments(edges, this.line)
      glow.renderOrder = 52
      const glint = new T.Mesh(src.geometry, this.light)
      glint.renderOrder = 51
      this.outline.add(glow, glint)
    }
  }
}
export class Trail {
  private root = new T.Group()
  private arrows?: T.InstancedMesh
  route: Route | null = null
  private broad?: T.Mesh
  private ribbon?: T.Mesh
  constructor(
    public scene: T.Scene,
    public ground: Spatial,
  ) {
    scene.add(this.root)
  }
  height(p: Point) {
    return this.ground.ground(p) + 0.31
  }
  set(r: Route | null) {
    if (r === this.route) return
    disposeObject(this.root)
    this.root = new T.Group()
    this.scene.add(this.root)
    this.route = r
    this.arrows = undefined
    if (!r || r.length < 0.1) return
    const points: Point[] = []
    for (let i = 1; i < r.path.length; i++) {
      let a = r.path[i - 1],
        b = r.path[i]
      const n = Math.max(1, Math.ceil(distance(a, b) / 1.35))
      for (let j = 0; j < n; j++) points.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)])
    }
    points.push(r.path.at(-1)!)
    const mesh = (colour: number, scale: number, y: number, order: number) => {
      const positions: number[] = [],
        uv: number[] = [],
        indices: number[] = []
      for (let i = 0; i < points.length; i++) {
        const a = points[Math.max(i - 1, 0)],
          b = points[Math.min(points.length - 1, i + 1)],
          v = points[i]
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
        for (let j of [-1, 1]) {
          positions.push(v[0], this.height(v) + y, v[1])
          uv.push(-Math.sin(ang) * scale * j, Math.cos(ang) * scale * j)
        }
        const k = i * 2
        if (i) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
      }
      const g = new T.BufferGeometry()
      g.setIndex(indices)
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      let m = new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: { colour: { value: new T.Color(colour) } },
        vertexShader: `void main(){
        float k=clamp(length(position-cameraPosition)*.00385,.19,7.);
        vec3 p=position+vec3(uv.x,0.,uv.y)*k;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform vec3 colour;
      void main(){
       gl_FragColor=vec4(colour,.94);
       #include <colorspace_fragment>
      }`,
      })
      const o = new T.Mesh(g, m)
      o.renderOrder = order
      o.frustumCulled = false
      this.root.add(o)
      return o
    }
    this.broad = mesh(0xfffcf7, 1.35, 0, 100)
    this.ribbon = mesh(0xb71f43, 0.93, 0.05, 101)
    const shape = new T.Shape()
    shape.moveTo(-0.54, 0.51)
    shape.lineTo(0, 0.98)
    shape.lineTo(0.54, 0.51)
    shape.lineTo(0.54, 0.07)
    shape.lineTo(0, 0.51)
    shape.lineTo(-0.54, 0.07)
    shape.closePath()
    const g = new T.ShapeGeometry(shape)
    g.rotateX(-Math.PI / 2)
    this.arrows = new T.InstancedMesh(
      g,
      new T.MeshBasicMaterial({
        color: 0xffffff,
        side: T.DoubleSide,
        toneMapped: false,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
      Math.max(2, Math.ceil(r.length / 6)),
    )
    this.arrows.frustumCulled = false
    this.arrows.renderOrder = 102
    this.root.add(this.arrows)
  }
  update(cam: T.PerspectiveCamera, clock: number) {
    if (!this.route || !this.arrows) return
    const nearGround = cam.position.y < 7.6
    for (const o of [this.broad, this.ribbon, this.arrows])
      if (o) (o.material as T.Material).depthTest = nearGround
    const route = this.route
    const space = clamp(cam.position.y * 0.084, 9, 89)
    const m = this.arrows,
      dummy = new T.Object3D()
    let k = 0
    for (let d = space * ((clock * 0.19) % 1); d < route.length - 0.5; d += space) {
      let p = sample(route, d),
        q = sample(route, d + 1)
      dummy.position.set(p[0], this.height(p) + 0.093, p[1])
      dummy.scale.setScalar(clamp(cam.position.distanceTo(dummy.position) * 0.0043, 0.21, 7))
      dummy.rotation.y = Math.atan2(p[0] - q[0], p[1] - q[1])
      dummy.updateMatrix()
      m.setMatrixAt(k++, dummy.matrix)
    }
    m.count = k
    m.instanceMatrix.needsUpdate = true
  }
}
