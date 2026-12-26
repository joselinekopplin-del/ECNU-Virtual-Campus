import * as THREE from 'three'
import { Alignment, type XYZ } from './alignment'

export type Surface =
  | 'concrete'
  | 'ashlar'
  | 'metal'
  | 'paint'
  | 'lamp'
  | 'asphalt'
  | 'paving'
  | 'timber'
  | 'inscription'
  | 'foliage'
type UV = [number, number]
export const stone = 0xb4b1a7
export const edge = 0xc7c4b8
export const iron = 0x515651
export const asphalt = 0x777877
export const white = 0xe0dfd6
export const paleYellow = 0xe8dfb4

// Reuse immutable pixels, not WebGL resources, across restarts and geographic chunks.
const tilePixels = new Map<Surface, Uint8Array<ArrayBuffer>>()
const granular = new Set<Surface>(['asphalt', 'paving', 'timber', 'ashlar', 'concrete'])
const tileSize = 256

// Hand-authored, tileable material variation. No photographs or web requests.
function* bakeGrain(type: Surface): Generator<void> {
  if (tilePixels.has(type)) return
  const n = tileSize,
    buf = new Uint8Array(n * n * 4)
  let seed = 87307
  const noise = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const stoneNoise = type === 'concrete' || type === 'ashlar'
  const field = Array.from({ length: 32 * 32 }, noise)
  function mottling(x: number, y: number, step: number): number {
    const a = Math.floor(x / step),
      b = Math.floor(y / step)
    const k = n / step - 1,
      u = x / step - a,
      v = y / step - b
    const row = (r: number) =>
      (1 - u) * field[(r & k) * 32 + (a & k)] + u * field[(r & k) * 32 + ((a + 1) & k)]
    return (1 - v) * row(b) + v * row(b + 1) - 0.5
  }
  for (let y = 0, i = 0; y < n; ++y) {
    for (let x = 0; x < n; ++x) {
      const r = noise()
      let value = 242 + (r - 0.5) * 26
      if (type === 'concrete') value = 232 + (r - 0.5) * 44
      if (type === 'asphalt') value = 230 + (r - 0.5) * 52 - (noise() > 0.955 ? 42 : 0)
      if (type === 'paving') {
        const col = (x + ((y >> 5) % 2) * 32) % 256
        const joint = col % 64 === 0 || y % 32 === 0
        value -= joint ? 58 : 3 * ((Math.floor(col / 64) + 3 * (y >> 5)) % 4)
      }
      if (type === 'timber') {
        const k = (x * Math.PI) / 8,
          f = (2 * Math.PI * y) / 256
        value -= (x % 16 === 0 ? 90 : 0) + ((x >> 4) % 3) * 8
        value += Math.sin(4 * k + 1.1 * Math.sin(f * 3 + 0.5 * k)) * 11
      }
      if (type === 'ashlar') {
        const row = Math.floor(y + r * 1.25 + mottling(x, y, 16) * 5 + 256) % 256
        const offset = [0, 23, 54, 13, 50, 3, 32, 19][row >> 5]
        const u = (x + offset + Math.floor(noise() * 2 + 3 * mottling(x, y, 8)) + 256) % 256
        const vertical = Math.min(u, Math.abs(u - 57), Math.abs(u - 137), Math.abs(u - 196), 256 - u)
        const joint = row % 32 < 2 || vertical < 1.5
        const tint = (Math.floor((u + 5) / 68) * 3 + (row >> 5) * 5) % 7
        value = (joint ? 54 : 242 - 8 * tint) + (r - 0.5) * 68
        if (!joint && (row % 32 === 2 || vertical === 2)) value += 36
      }
      if (stoneNoise) {
        const m = mottling(x, y, 32) + 0.76 * mottling(x, y, 8)
        value += (type === 'ashlar' ? 62 : 22) * m
      }
      const c = Math.min(255, Math.max(0, Math.round(value)))
      buf[i++] = c
      buf[i++] = c
      buf[i++] = c
      buf[i++] = 255
    }
    if (y % 8 === 7) yield
  }
  tilePixels.set(type, buf)
}

function grain(type: Surface): THREE.DataTexture {
  const tex = new THREE.DataTexture(tilePixels.get(type)!, tileSize, tileSize, THREE.RGBAFormat)
  const tile = type === 'timber' ? 3.2 : type === 'asphalt' ? 2 : type === 'ashlar' ? 2.95 : 2.4
  tex.repeat.set(1 / tile, 1 / tile)
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.generateMipmaps = true
  tex.needsUpdate = true
  tex.name = 'Bridge · ' + type
  return tex
}

function* inscription(): Generator<'glyph' | void, THREE.Texture | null> {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 100
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#aa9a82'
  ctx.fillRect(0, 0, 512, 100)
  ctx.font = 'bold 80px KaiTi, STKaiti, "Songti SC", SimSun, serif'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  // The first CJK glyph may initialize a font backend. Keep it out of a busy slice.
  yield 'glyph'
  // Traditional right-to-left lettering on the lintel. Reconstructed, not a rubbing.
  for (const [k, ch] of Array.from('橋義尚').entries()) {
    const x = 120 + k * 136
    ctx.fillStyle = '#665a48'
    ctx.fillText(ch, x + 3, 56)
    ctx.fillStyle = '#e0d4bc'
    ctx.fillText(ch, x, 52)
    yield
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.name = '尚義橋 · 侧额题字'
  tex.anisotropy = 4
  return tex
}

function material(kind: Surface, near: boolean): THREE.MeshStandardMaterial {
  const lamp = kind === 'lamp',
    paint = kind === 'paint',
    metal = kind === 'metal'
  const m = new THREE.MeshStandardMaterial({
    name: 'Bridge · ' + kind,
    vertexColors: true,
    roughness: metal ? 0.46 : lamp ? 0.32 : kind === 'timber' ? 0.73 : 0.9,
    metalness: metal ? 0.56 : 0,
    polygonOffset: paint,
    polygonOffsetFactor: paint ? -1 : 0,
    polygonOffsetUnits: paint ? -1 : 0,
    side: kind === 'foliage' ? THREE.DoubleSide : THREE.FrontSide,
  })
  if (lamp) {
    m.emissive.setHex(0xffdfaa)
    m.emissiveIntensity = 0
    m.userData.lamp = true
  }
  if (near && granular.has(kind)) m.map = grain(kind)
  if (near && kind === 'ashlar') {
    m.bumpMap = m.map
    m.bumpScale = 0.012
  }
  return m
}

type Batch = {
  pos: number[]
  normals: number[]
  colors: number[]
  uv: number[]
  index: number[]
  kind: Surface
  zone: string
}
const defaultUV = (p: XYZ, mode: number): UV =>
  mode === 1 ? [p[0], p[2]] : mode === 2 ? [p[0], p[1]] : [p[2], p[1]]

/** All local builders append indexed faces to a small set of static draw batches. */
export class Fabric {
  private readonly bins = new Map<string, Batch>()
  private readonly colors = new Map<number, THREE.Color>()
  readonly near: boolean
  constructor(lod: 0 | 1) {
    this.near = lod === 1
  }

  bin(kind: Surface, zone: string): Batch {
    if (!this.near && !['lamp', 'metal', 'paint', 'foliage'].includes(kind)) kind = 'concrete'
    if (!this.near || !['concrete', 'asphalt', 'metal', 'paint'].includes(kind)) zone = 'all'
    const key = kind + ':' + zone
    let b = this.bins.get(key)
    if (!b) {
      b = { pos: [], normals: [], colors: [], uv: [], index: [], kind, zone }
      this.bins.set(key, b)
    }
    return b
  }

  rgb(hex: number): THREE.Color {
    let c = this.colors.get(hex)
    if (!c) {
      c = new THREE.Color(hex)
      this.colors.set(hex, c)
    }
    return c
  }

  *finish(): Generator<'glyph' | void, THREE.Group> {
    const group = new THREE.Group()
    const materials = new Map<Surface, THREE.MeshStandardMaterial>()
    group.name = '樱桃河与校区周边桥梁 · ' + (this.near ? '近景' : '远景')
    let tris = 0
    for (const [key, b] of this.bins) {
      if (this.near && granular.has(b.kind)) yield* bakeGrain(b.kind)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3))
      g.setAttribute('color', new THREE.Uint8BufferAttribute(b.colors, 3, true))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2))
      g.setIndex(b.index)
      this.bins.delete(key)
      yield
      g.computeBoundingBox()
      g.boundingSphere = g.boundingBox!.getBoundingSphere(new THREE.Sphere())
      let mat = materials.get(b.kind)
      if (!mat) {
        mat = material(b.kind, this.near)
        if (b.kind === 'inscription') mat.map = yield* inscription()
        materials.set(b.kind, mat)
      }
      const mesh = new THREE.Mesh(g, mat)
      mesh.name = group.name + ' · ' + b.zone + ' · ' + b.kind
      mesh.receiveShadow = b.kind !== 'lamp'
      mesh.castShadow = !['lamp', 'paint', 'foliage', 'inscription'].includes(b.kind)
      mesh.matrixAutoUpdate = false
      mesh.updateMatrix()
      group.add(mesh)
      tris += b.index.length / 3
      yield
    }
    group.userData.triangles = tris
    return group
  }
}

export class Bridge {
  readonly zone: string
  readonly detail: boolean
  readonly spacing: number
  readonly stations: number[]
  private readonly elevations: number[]
  constructor(
    readonly group: Fabric,
    readonly line: Alignment,
  ) {
    this.zone = line.deck.style === 'city' ? 'perimeter' : line.pts[0][1] < 0 ? 'north' : 'south'
    this.detail = group.near && this.zone !== 'perimeter'
    this.spacing = Math.min(
      this.detail ? 1.05 : this.zone === 'perimeter' ? 5.5 : 3.4,
      line.length / (this.detail ? 17 : 10),
    )
    this.stations = line.cuts(0, line.length, this.spacing)
    this.elevations = this.stations.map(v => line.height(v))
  }

  // Resample the actual triangulated deck, including at short markings' endpoints.
  // Independent analytic samples can put a painted dash underneath a coarse LOD.
  level(s: number): number {
    const xs = this.stations
    if (s <= 0 || s >= this.line.length || this.line.stone) return this.line.height(s)
    let i = 0
    while (i + 2 < xs.length && s > xs[i + 1]) i++
    const f = (s - xs[i]) / (xs[i + 1] - xs[i])
    return (1 - f) * this.elevations[i] + f * this.elevations[i + 1]
  }

  private span(a: number, b: number): number[] {
    return [a, ...this.stations.filter(v => v > a + 1e-5 && v < b - 1e-5), b]
  }

  face(material: Surface, tint: number, p: XYZ[], uv?: UV[], shade = 1): void {
    const q = p.map(v => this.line.toWorld(v))
    const [a, b, c] = q
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const ux = c[0] - a[0],
      uy = c[1] - a[1],
      uz = c[2] - a[2]
    const nx = dy * uz - dz * uy,
      ny = dz * ux - dx * uz,
      nz = dx * uy - dy * ux
    const len = Math.hypot(nx, ny, nz)
    if (len < 1e-9) return
    const bin = this.group.bin(material, this.zone),
      start = bin.pos.length / 3
    const color = this.group.rgb(tint)
    // Preserve true scales along a span. On a fascia the V coordinate is absolute height.
    const mode =
      Math.abs(ny) > len * 0.58
        ? 1
        : Math.max(Math.abs(p[1][0] - p[0][0]), Math.abs(p[2][0] - p[0][0])) > 1e-4
          ? 2
          : 0
    const r = Math.round(color.r * shade * 255)
    const g = Math.round(color.g * shade * 255)
    const blue = Math.round(color.b * shade * 255)
    for (let i = 0; i < q.length; i++) {
      const [u, v] = uv ? uv[i] : defaultUV(p[i], mode)
      bin.pos.push(...q[i])
      const damp = material === 'ashlar' ? Math.min(1, 0.46 + 0.55 * (q[i][1] + 1.05)) : 1
      bin.colors.push(Math.round(r * damp), Math.round(g * damp), Math.round(blue * damp))
      bin.normals.push(nx / len, ny / len, nz / len)
      bin.uv.push(u, v)
    }
    bin.index.push(start, start + 1, start + 2)
    if (q.length === 4) bin.index.push(start, start + 2, start + 3)
  }

  // Four-sided profile swept from station a to b. Caps are selectable for abutting parts.
  prism(
    a: number,
    b: number,
    l: number,
    r: number,
    a0: number,
    b0: number,
    a1: number,
    b1: number,
    color: number,
    mat: Surface = 'concrete',
    caps = 3,
    top = true,
    underside = true,
  ): void {
    if (b - a < 1e-5 || r - l < 1e-5) return
    const al: XYZ = [a, a0, l],
      ar: XYZ = [a, a0, r]
    const bl: XYZ = [b, b0, l],
      br: XYZ = [b, b0, r]
    const A: XYZ = [a, a1, l],
      B: XYZ = [b, b1, l],
      C: XYZ = [b, b1, r],
      D: XYZ = [a, a1, r]
    if (top) this.face(mat, color, [A, D, C, B])
    if (underside) this.face(mat, color, [al, bl, br, ar], undefined, 0.62)
    this.face(mat, color, [al, A, B, bl], undefined, 0.95)
    this.face(mat, color, [ar, br, C, D], undefined, 0.95)
    if (caps & 1) this.face(mat, color, [al, ar, D, A])
    if (caps & 2) this.face(mat, color, [bl, B, C, br])
  }

  box(
    a: number,
    b: number,
    l: number,
    r: number,
    y0: number,
    y1: number,
    color: number,
    mat: Surface = 'concrete',
  ): void {
    this.prism(a, b, l, r, y0, y0, y1, y1, color, mat)
  }

  // A strip at a constant distance above the walking surface. No interior end caps.
  sweep(
    a: number,
    b: number,
    l: number,
    r: number,
    low: number,
    high: number,
    color: number,
    mat: Surface = 'concrete',
    spacing = this.spacing,
  ): void {
    const xs = spacing === this.spacing ? this.span(a, b) : this.line.cuts(a, b, spacing)
    for (let i = 1; i < xs.length; i++) {
      const s = xs[i - 1],
        e = xs[i],
        u = this.level(s),
        v = this.level(e)
      this.prism(
        s,
        e,
        l,
        r,
        u + low,
        v + low,
        u + high,
        v + high,
        color,
        mat,
        (i === 1 ? 1 : 0) + (i === xs.length - 1 ? 2 : 0),
      )
    }
  }

  strip(a: number, b: number, l: number, r: number, dy: number, color: number, mat: Surface): void {
    const xs = this.span(a, b)
    for (let i = 1; i < xs.length; i++) {
      const s = xs[i - 1],
        e = xs[i]
      const u = this.level(s) + dy,
        v = this.level(e) + dy
      this.face(mat, color, [
        [s, u, l],
        [s, u, r],
        [e, v, r],
        [e, v, l],
      ])
    }
  }

  // Tapered pole or a circular lamp. Sampling around the diagonal avoids axis bias.
  post(
    s: number,
    z: number,
    y0: number,
    y1: number,
    rb: number,
    rt: number,
    color: number,
    mat: Surface = 'metal',
    n = 8,
  ): void {
    const p = (i: number, r: number, y: number): XYZ => {
      const a = ((i + 0.5) * 2 * Math.PI) / n
      return [s + Math.cos(a) * r, y, z + Math.sin(a) * r]
    }
    for (let i = 0; i < n; i++) {
      const b = p(i, rb, y0),
        t = p(i, rt, y1),
        u = p(i + 1, rt, y1)
      this.face(mat, color, [b, t, u, p(i + 1, rb, y0)])
      this.face(mat, color, [[s, y1, z], u, t])
    }
  }
}
