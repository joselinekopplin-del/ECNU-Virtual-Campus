import { athleticLighting } from './lighting'
import * as THREE from 'three'

export type P = [number, number]
export type V = [number, number, number]
export type Layer = 'ground' | 'paint' | 'stone' | 'metal' | 'glass' | 'flood' | 'wire' | 'letters'
export type Detail = 0 | 1

type Pool = {
  xyz: number[]
  col: number[]
  nor: number[]
  uv: number[]
  idx: number[]
}
const colourCache = new Map<number, THREE.Color>()
function linear(hex: number) {
  let c = colourCache.get(hex)
  if (!c) {
    c = new THREE.Color(hex)
    colourCache.set(hex, c)
  }
  return c
}
function textile(kind: 'rubber' | 'net') {
  const n = kind === 'rubber' ? 128 : 32
  const pixels = new Uint8Array(n * n * 4)
  let seed = 19357
  for (let j = 0; j < n; ++j)
    for (let i = 0; i < n; ++i) {
      const o = (i + j * n) * 4
      seed = (1664525 * seed + 1013904223) >>> 0
      const y = kind === 'rubber' ? 207 + ((seed >>> 24) % 49) : 255
      const wire = (i + j) % 32 < 2 || (32 + j - i) % 32 < 2
      pixels[o] = pixels[o + 1] = pixels[o + 2] = y
      pixels[o + 3] = kind === 'rubber' || wire ? 255 : 0
    }
  const t = new THREE.DataTexture(pixels, n, n, THREE.RGBAFormat)
  t.name = 'athletics.' + kind
  t.generateMipmaps = true
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.anisotropy = 4
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

function signage() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 182px "Microsoft YaHei", "Noto Sans SC", sans-serif'
  ctx.fillStyle = 'white'
  ctx.fillText('体 育 与 健 康 学 院', 768, 132, 1490)
  ctx.font = 'bold 165px "Microsoft YaHei", "Noto Sans SC", sans-serif'
  ctx.fillText('求 实 创 造    为 人 师 表', 768, 380, 1460)
  const t = new THREE.CanvasTexture(canvas)
  t.name = 'athletics.lettering'
  t.anisotropy = 4
  return t
}

export function material(k: Layer, lod: Detail) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.87, metalness: 0.01 })
  m.name = 'athletics.' + k
  if (k === 'metal') {
    m.metalness = 0.37
    m.roughness = 0.46
  }
  if (k === 'ground' && lod) m.map = textile('rubber')
  if (k === 'paint') {
    m.polygonOffset = true
    m.polygonOffsetFactor = -1
    m.polygonOffsetUnits = -2
    m.roughness = 0.93
  }
  if (k === 'glass') {
    m.userData.window = true
    m.roughness = 0.26
    m.metalness = 0.29
  }
  if (k === 'flood') {
    m.userData.lamp = true
    m.roughness = 0.22
  }
  if (k === 'wire' || k === 'letters') {
    m.map = k === 'wire' ? textile('net') : signage()
    m.side = THREE.DoubleSide
    if (k === 'wire') {
      // Tiny diamonds converge to a faint veil at distance, instead of shimmering.
      m.transparent = true
      m.opacity = 0.82
      m.depthWrite = false
      m.alphaTest = 0.035
      m.forceSinglePass = true
    } else {
      m.alphaTest = 0.35
      m.alphaToCoverage = true
    }
    m.roughness = 0.65
  }
  // Construction strips and roof seams have a visible underside at ground level.
  if (k === 'metal' || k === 'stone' || k === 'glass' || k === 'flood') m.side = THREE.DoubleSide
  return m
}
const square: P[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]
const xAxis = new THREE.Vector3(1, 0, 0)
const yAxis = new THREE.Vector3(0, 1, 0)

/** One indexed buffer per material for both sports areas. No loops over scene objects per seat. */
export class Batch {
  private pools = new Map<Layer, Pool>()
  private cx = 0
  private cz = 0
  private ca = 1
  private sa = 0
  constructor(public readonly lod: Detail) {}

  frame(center: P = [0, 0], angle = 0) {
    this.cx = center[0]
    this.cz = center[1]
    this.ca = Math.cos(angle)
    this.sa = Math.sin(angle)
  }

  private face(p: V[], hex: number, layer: Layer, uv?: P[]) {
    let pool = this.pools.get(layer)
    if (!pool) {
      pool = { xyz: [], col: [], nor: [], uv: [], idx: [] }
      this.pools.set(layer, pool)
    }
    const c = linear(hex),
      i0 = pool.xyz.length / 3
    const ax = p[1][0] - p[0][0],
      ay = p[1][1] - p[0][1],
      az = p[1][2] - p[0][2]
    const bx = p[2][0] - p[0][0],
      by = p[2][1] - p[0][1],
      bz = p[2][2] - p[0][2]
    const nx = ay * bz - az * by,
      ny = az * bx - ax * bz,
      nz = ax * by - ay * bx
    const len = Math.hypot(nx, ny, nz)
    if (len < 1e-9) return
    const wx = (nx * this.ca - nz * this.sa) / len
    const wz = (nx * this.sa + nz * this.ca) / len
    for (let k = 0; k < p.length; ++k) {
      const [x, y, z] = p[k]
      pool.xyz.push(this.cx + x * this.ca - z * this.sa, y, this.cz + x * this.sa + z * this.ca)
      pool.nor.push(wx, ny / len, wz)
      pool.col.push(c.r, c.g, c.b)
      if (uv) pool.uv.push(uv[k][0], uv[k][1])
      else if (layer === 'ground') pool.uv.push(x / 5, z / 5)
      else pool.uv.push(square[k][0], square[k][1])
    }
    pool.idx.push(i0, i0 + 1, i0 + 2)
    if (p.length === 4) pool.idx.push(i0, i0 + 2, i0 + 3)
  }

  quad(a: V, b: V, c: V, d: V, colour: number, layer: Layer = 'stone', uv?: P[]) {
    this.face([a, b, c, d], colour, layer, uv)
  }
  tri(a: V, b: V, c: V, colour: number, layer: Layer = 'stone') {
    this.face([a, b, c], colour, layer)
  }
  tile(x: number, z: number, w: number, d: number, y: number, col: number, layer: Layer = 'ground') {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - d / 2,
      e = z + d / 2
    this.quad([a, y, c], [a, y, e], [b, y, e], [b, y, c], col, layer)
  }
  panel(poly: P[], top: number, colour: number, layer: Layer = 'ground', holes: P[][] = []) {
    const ring = poly.map(([x, z]) => new THREE.Vector2(x, z))
    const cutouts = holes.map(hole => hole.map(([x, z]) => new THREE.Vector2(x, z)))
    const pts: V[] = [...poly, ...holes.flat()].map(([x, z]) => [x, top, z])
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring, cutouts)) {
      this.tri(pts[a], pts[c], pts[b], colour, layer)
    }
  }
  prism(poly: P[], y0: number, y1: number, colour: number, roof = colour, layer: Layer = 'stone') {
    this.panel(poly, y1, roof, layer)
    const dir = THREE.ShapeUtils.isClockWise(poly.map(([x, z]) => new THREE.Vector2(x, z)))
    for (let k = 0; k < poly.length; ++k) {
      const [x, z] = poly[k],
        [xx, zz] = poly[(k + 1) % poly.length]
      if (dir) this.quad([x, y0, z], [xx, y0, zz], [xx, y1, zz], [x, y1, z], colour, layer)
      else this.quad([xx, y0, zz], [x, y0, z], [x, y1, z], [xx, y1, zz], colour, layer)
    }
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colour: number,
    layer: Layer = 'stone',
    yaw = 0,
    base = true,
  ) {
    const ca = Math.cos(yaw),
      sa = Math.sin(yaw)
    const side = (i: number, j: number, k: number): V => [
      x + (i * w * ca - k * d * sa) * 0.5,
      y + j * h * 0.5,
      z + (i * w * sa + k * d * ca) * 0.5,
    ]
    const a = side(-1, -1, -1),
      b = side(1, -1, -1),
      c = side(1, -1, 1),
      e = side(-1, -1, 1)
    const A = side(-1, 1, -1),
      B = side(1, 1, -1),
      C = side(1, 1, 1),
      E = side(-1, 1, 1)
    this.quad(A, E, C, B, colour, layer)
    this.quad(a, A, B, b, colour, layer)
    this.quad(b, B, C, c, colour, layer)
    this.quad(c, C, E, e, colour, layer)
    this.quad(e, E, A, a, colour, layer)
    if (base) this.quad(a, b, c, e, colour, layer)
  }
  bar(a: V, b: V, r: number, colour: number, sides = 4, layer: Layer = 'metal', end = r) {
    const s = new THREE.Vector3(...a),
      t = new THREE.Vector3(...b)
    const w = t.clone().sub(s)
    if (w.lengthSq() < 1e-9) return
    w.normalize()
    const u = new THREE.Vector3().crossVectors(w, Math.abs(w.y) > 0.95 ? xAxis : yAxis).normalize()
    const v = new THREE.Vector3().crossVectors(w, u).normalize()
    const at = (p: THREE.Vector3, rad: number, i: number): V => {
      const a = ((i + 0.5) * Math.PI * 2) / sides
      return p
        .clone()
        .addScaledVector(u, Math.cos(a) * rad)
        .addScaledVector(v, Math.sin(a) * rad)
        .toArray() as V
    }
    let lastA = at(s, r, 0),
      lastB = at(t, end, 0)
    for (let i = 1; i <= sides; i++) {
      const aa = at(s, r, i),
        bb = at(t, end, i)
      this.quad(lastA, aa, bb, lastB, colour, layer)
      lastA = aa
      lastB = bb
    }
  }
  mesh(a: P, b: P, lo: number, hi: number, colour: number, size = 0.13) {
    if (!this.lod) return
    const u = Math.hypot(a[0] - b[0], a[1] - b[1]) / size,
      v = (hi - lo) / size
    this.quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], colour, 'wire', [
      [0, 0],
      [u, 0],
      [u, v],
      [0, v],
    ])
  }

  finish() {
    const g = new THREE.Group()
    g.name = 'athletics.lod' + this.lod
    const lens = material('flood', this.lod)
    this.pools.forEach((p, k) => {
      const buf = new THREE.BufferGeometry()
      buf.setIndex(p.idx)
      buf.setAttribute('position', new THREE.Float32BufferAttribute(p.xyz, 3))
      buf.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3))
      buf.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3))
      if (k === 'wire' || k === 'ground' || k === 'letters')
        buf.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2))
      buf.computeBoundingBox()
      buf.computeBoundingSphere()
      const m = k === 'flood' ? lens : material(k, this.lod)
      athleticLighting(m, k, lens.emissive)
      const mesh = new THREE.Mesh(buf, m)
      mesh.name = 'athletics.' + k
      mesh.castShadow = k === 'stone' || k === 'metal' || k === 'glass'
      mesh.receiveShadow = true
      g.add(mesh)
    })
    this.pools.clear()
    return g
  }
}
