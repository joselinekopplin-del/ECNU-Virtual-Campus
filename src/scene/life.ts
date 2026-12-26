/** Small, site-independent character meshes. Every journey is sampled from the same pedestrian graph
 * as the navigation panel. All characters share three instanced batches, and carry no user data. */
import * as T from 'three'
import { rng } from '../data'
import type { Data, Settings, Point } from '../data'
import { Router, sample } from '../route'
import type { Route } from '../route'
import type { Spatial } from '../spatial'
import type { WeatherSystem } from './atmosphere'
type V = [number, number, number]
type Passerby = {
  track: Route
  cycle: boolean
  speed: number
  start: number
  color: number
  trousers: number
  head: number
  bag: number
  stature: number
  accent: number
}
const dark = 0x24262a
export class People {
  private pool: Passerby[] = []
  private body: T.InstancedMesh
  private wheel: T.InstancedMesh
  private shadow: T.InstancedMesh
  private item = new T.Object3D()
  private col = new T.Color()
  private up = new T.Vector3(0, 1, 0)
  private pos = new T.Vector3()
  private aim = new T.Vector3()
  private rot = new T.Quaternion()
  constructor(
    data: Data,
    private scene: T.Scene,
    graph: Router,
    private spatial: Spatial,
    private settings: Settings,
    private sky: WeatherSystem,
  ) {
    const rand = rng(218)
    const pairs = [
      ['southgate', 'w544282891'],
      ['w544282891', 'r3900454'],
      ['w544282891', 'westgate'],
      ['w544282891', 'w288190693'],
      ['w293675413', 'w288190693'],
      ['w288190693', 'w288190692'],
      ['w288190683', 'w288190684'],
      ['w288190683', 'westgate'],
      ['w535583343', 'w443577553'],
      ['w288190697', 'w288190701'],
      ['w288190697', 'w288190699'],
      ['w288190697', 'westgate'],
      ['w288194918', 'w288194917'],
      ['w288190707', 'w288194911'],
      ['w288190707', 'northgate'],
      ['w287716139', 'w287716143'],
      ['w249854308', 'w288190702'],
      ['w288190702', 'w288190703'],
      ['w288190690', 'w288190692'],
      ['w288190686', 'w288190687'],
      ['blossom', 'w288190703'],
      ['w288190689', 'w535583343'],
      ['w288190701', 'southgate'],
      ['w288190708', 'w288190703'],
      ['w838958906', 'w288190693'],
      ['w288190684', 'w288190685'],
      ['w288190703', 'w293675413'],
      ['w288190689', 'blossom'],
      ['w288190686', 'blossom'],
      ['w288190692', 'w544282891'],
      ['w288190683', 'w544282891'],
      ['westgate', 'w288194924'],
      ['w544282891', 'w288190701'],
      ['w288190697', 'w535583343'],
      ['w288190696', 'r7102102'],
      ['w249854310', 'w541887328'],
    ]
    const pick = (a: number[]) => a[Math.floor(rand() * a.length)]
    for (let index = 0; index < 2; index++)
      for (let [a, b] of pairs) {
        const start = data.byId.get(a),
          end = data.byId.get(b)
        if (start?.node == null || end?.node == null) continue
        const q = graph.route(start.node, end.node)
        if (!q || q.length < 22) continue
        const cycle =
          rand() < 0.31 && q.length > 140 && !q.nodes.some(n => spatial.ground(data.graph.nodes[n]) > 1.25)
        this.pool.push({
          track: q,
          cycle,
          speed: (cycle ? 3.6 : 1.07) * (1 + rand() * 0.46),
          start: rand() * q.length * 2,
          color: pick([
            0xdda55b, 0x557784, 0x253752, 0x932d3e, 0xe2e1d7, 0x6a826c, 0x3e7b8b, 0xdcc9b7, 0x96999f,
            0xe7e2d7, 0x4b4759,
          ]),
          trousers: pick([0x323539, 0x345275, 0x403c37, 0x69767b, 0x2f3442, 0x7f7068]),
          head: pick([0x191c1c, 0x28201d, 0x452f25]),
          bag: pick([0x3a4653, 0x725442, 0x313531, 0x716a5d]),
          stature: 0.92 + rand() * 0.145,
          accent: pick([0x397c91, 0xe6a033, 0x9d4044, 0xb5b9ae]),
        })
      }
    // A unit ellipsoid and a toroidal rim are oriented using skeleton segment endpoints.
    const prototype = new T.SphereGeometry(1, 8, 6)
    const cloth = new T.MeshStandardMaterial({ roughness: 0.83 })
    this.body = new T.InstancedMesh(prototype, cloth, Math.max(1, this.pool.length * 44))
    this.wheel = new T.InstancedMesh(
      new T.TorusGeometry(0.297, 0.023, 5, 22),
      new T.MeshStandardMaterial({ color: 0x252829, roughness: 0.75 }),
      Math.max(1, this.pool.length * 2),
    )
    const flat = new T.PlaneGeometry(1, 1)
    flat.rotateX(-Math.PI / 2)
    const shade = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: sky.uniforms,
      vertexShader: `varying vec2 a; void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float day;varying vec2 a;void main(){float d=length(a-.5);gl_FragColor=vec4(.06,.073,.057,(1.-smoothstep(.03,.5,d))*.41*(.58+.42*day));}`,
    })
    this.shadow = new T.InstancedMesh(flat, shade, this.pool.length)
    this.body.castShadow = true
    this.wheel.castShadow = true
    this.body.name = '步行与骑行'
    this.wheel.name = '自行车轮'
    this.shadow.name = '动态接触影'
    for (let m of [this.body, this.wheel, this.shadow]) {
      m.count = 0
      m.frustumCulled = false
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      m.receiveShadow = m !== this.shadow
      this.scene.add(m)
    }
    this.body.setColorAt(0, this.col)
  }
  private add(m: T.InstancedMesh, p: V, scale: V, rot: T.Quaternion | null, c?: number) {
    const o = this.item
    o.position
      .set(...p)
      .applyQuaternion(this.rot)
      .add(this.pos)
    o.scale.set(...scale)
    o.quaternion.copy(this.rot)
    if (rot) o.quaternion.multiply(rot)
    o.updateMatrix()
    m.setMatrixAt(m.count, o.matrix)
    if (c !== undefined) m.setColorAt(m.count, this.col.setHex(c))
    m.count++
  }
  private oval(p: V, w: number, h: number, d: number, c: number) {
    this.add(this.body, p, [w, h, d], null, c)
  }
  private segment(a: V, b: V, r: number, c: number) {
    let v = this.aim.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const l = v.length()
    if (!l) return
    const q = new T.Quaternion().setFromUnitVectors(this.up, v.normalize())
    this.add(
      this.body,
      [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5],
      [r, l * 0.5 + r * 0.52, r * 0.91],
      q,
      c,
    )
  }
  private person(q: Passerby, t: number) {
    const bike = q.cycle
    const gait = t * q.speed * (bike ? 1.51 : 4.48) + q.start
    const pelvis = (bike ? 0.934 : 0.914 + Math.cos(gait * 2) * 0.025) * q.stature
    const shift = bike ? -0.156 : 0
    const tilt = bike ? 0.166 : 0.023
    let skin = 0xc59b82
    this.oval([0, pelvis, shift], 0.166, 0.126, 0.13, q.trousers)
    this.oval([0, pelvis + 0.253, shift + tilt * 0.5], 0.201, 0.346, 0.137, q.color)
    this.oval([0, pelvis + 0.401, shift + tilt], 0.239, 0.127, 0.139, q.color)
    this.oval([0, pelvis + 0.608, shift + tilt + 0.036], 0.088, 0.118, 0.082, skin)
    this.oval([0, pelvis + 0.711, shift + tilt + 0.046], 0.113, 0.147, 0.12, skin)
    this.oval([0, pelvis + 0.777, shift + tilt + 0.023], 0.122, 0.104, 0.129, q.head)
    this.oval([0, pelvis + 0.701, shift + tilt - 0.041], 0.107, 0.117, 0.079, q.head)
    if (q.start % 1 > 0.25) {
      this.oval([0, pelvis + 0.31, shift - 0.113 + tilt * 0.32], 0.161, 0.233, 0.107, q.bag)
      for (let j of [-1, 1])
        this.segment(
          [j * 0.135, pelvis + 0.5, shift + tilt - 0.05],
          [j * 0.135, pelvis + 0.31, shift + tilt + 0.11],
          0.026,
          q.bag,
        )
    }
    for (const k of [-1, 1]) {
      const wave = Math.sin(gait) * k,
        up = Math.cos(gait) * k
      const ankle: V = bike
        ? [k * 0.115, 0.356 + 0.142 * up, 0.14 * wave]
        : [k * 0.099, 0.094 + Math.max(0, -up) * 0.145, 0.289 * wave]
      const knee: V = bike
        ? [k * 0.121, 0.682 + up * 0.112, 0.224 + wave * 0.096]
        : [k * 0.101, 0.489 + 0.038 * wave + 0.06 * Math.max(0, -up), 0.136 * wave + 0.059]
      this.segment([k * 0.078, pelvis, shift], knee, 0.099, q.trousers)
      this.segment(knee, ankle, 0.076, q.trousers)
      this.oval(
        [ankle[0], ankle[1] - 0.029, ankle[2] + 0.046],
        0.079,
        0.052,
        0.145,
        q.start % 1 < 0.5 ? 0xe0e0d4 : 0x3b3d43,
      )
      const elbow: V = [k * 0.237, pelvis + 0.175, bike ? 0.112 : -wave * 0.135]
      const wrist: V = [
        k * 0.209,
        bike ? 1.105 : pelvis - 0.042 + (1 - up) * 0.026,
        bike ? 0.37 : -wave * 0.249 + 0.105,
      ]
      this.segment([k * 0.199, pelvis + 0.412, shift + tilt], elbow, 0.071, q.color)
      this.segment(elbow, wrist, 0.057, q.color)
      this.oval(wrist, 0.056, 0.082, 0.056, skin)
    }
    if (bike) {
      const quat = new T.Quaternion().setFromAxisAngle(this.up, Math.PI * 0.5)
      for (let d of [-0.517, 0.517]) this.add(this.wheel, [0, 0.337, d], [1, 1, 1], quat)
      const links: [V, V][] = [
        [
          [0, 0.34, -0.52],
          [0, 0.34, 0],
        ],
        [
          [0, 0.34, -0.52],
          [0, 0.814, -0.18],
        ],
        [
          [0, 0.814, -0.18],
          [0, 0.34, 0],
        ],
        [
          [0, 0.814, -0.18],
          [0, 0.84, 0.346],
        ],
        [
          [0, 0.34, 0],
          [0, 0.84, 0.346],
        ],
        [
          [0, 0.34, 0.517],
          [0, 1.096, 0.32],
        ],
        [
          [-0.25, 1.096, 0.32],
          [0.25, 1.096, 0.32],
        ],
      ]
      for (let [a, b] of links) this.segment(a, b, 0.029, q.accent)
      this.oval([0, 0.857, -0.17], 0.139, 0.052, 0.16, dark)
      this.oval([0, 0.756, 0.57], 0.207, 0.124, 0.147, 0x383d43)
    }
    this.add(this.shadow, [0, 0.029, 0], [0.98, 1, bike ? 2.26 : 1.03], null)
  }
  update(cam: T.PerspectiveCamera, t: number) {
    const p = cam.position
    for (const m of [this.body, this.wheel, this.shadow]) m.count = 0
    if (p.y > 265 || !this.settings.life) return
    const q = this.settings.quality,
      limit = [155, 221, 305, 390][q]
    const f = cam.getWorldDirection(new T.Vector3())
    const amount =
      (0.54 + 0.46 * this.sky.uniforms.day.value) * (this.settings.weather === '小雨' ? 0.47 : 1)
    for (let j = 0; j < this.pool.length * amount; j++) {
      const a = this.pool[j],
        l = a.track.length
      let x = (a.start + t * a.speed) % (l * 2),
        sign = x > l ? -1 : 1
      x = sign > 0 ? x : l * 2 - x
      const pos = sample(a.track, x),
        dx = pos[0] - p.x,
        dz = pos[1] - p.z
      if (dx * dx + dz * dz > limit * limit || dx * f.x + dz * f.z - p.y * f.y < -2) continue
      const pre = sample(a.track, x - 0.62),
        next = sample(a.track, x + 0.62)
      let yaw = Math.atan2(sign * (next[0] - pre[0]), sign * (next[1] - pre[1]))
      let side = (a.cycle ? 0.51 : 0.79) * ((a.start % 1) + 0.69)
      const test: Point = [pos[0] - side * Math.cos(yaw), pos[1] + side * Math.sin(yaw)]
      const v = this.spatial.legal(test) ? test : pos
      if (Math.hypot(v[0] - p.x, v[1] - p.z) < 1.12 && p.y < 3) continue
      this.pos.set(v[0], this.spatial.ground(v), v[1])
      this.rot.setFromAxisAngle(this.up, yaw)
      this.person(a, t)
    }
    for (const m of [this.body, this.wheel, this.shadow]) {
      if (m.count > 0) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
    }
  }
}
