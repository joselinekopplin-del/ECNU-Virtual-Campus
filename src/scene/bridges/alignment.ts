/**
 * Metric coordinates in this file are [distance along road, absolute Y, offset to right].
 * Coordinates in the public road file and the scene's horizontal plane are [east, south].
 */
export type XZ = [number, number]
export type XYZ = [number, number, number]
export type Deck = {
  id: string
  a: XZ
  b: XZ
  p?: XZ[]
  style: string
  width: number
  rise: number
  divided?: boolean
}

export const BASE = 0.085
export const POND = -0.95
export const STONE_ID = 'w351181088'
const cache = new WeakMap<Deck, Alignment>()
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const dist = (a: XZ, b: XZ) => Math.hypot(b[0] - a[0], b[1] - a[1])
const lerp = (a: number, b: number, f: number) => a + (b - a) * f

// Distances from each road's first OSM node to its intersections with the water.
// These keep piers in the river even where the bridge tag includes a long approach.
const banks: Record<string, XZ> = {
  w130799775: [12.26, 27.13],
  w130799787: [9.75, 24.55],
  w131648499: [4.63, 25.06],
  w131648501: [11.01, 26.64],
  w131648506: [11.09, 29.24],
  w131648511: [0.57, 22.63],
  w131648536: [11.53, 32.2],
  w131648538: [12.66, 28.44],
  w131648543: [2.05, 22.39],
  w131648552: [14.62, 29.75],
  w293675423: [6.75, 22.39],
  w351181088: [1.02, 13.73],
  w838958906: [2.67, 16.92],
  w838958908: [0.24, 16.11],
  w838958910: [21.37, 36.08],
  w1013082420: [7.49, 21.27],
  w1013082422: [7.91, 22.59],
  guanghua: [21.5, 36.62],
  'hongmei-bank': [4.86, 25.85],
  'grad-bridge': [3.46, 23.74],
}

export class Alignment {
  readonly pts: XZ[]
  readonly offsets: XZ[] = []
  readonly lengths: number[] = [0]
  readonly length: number
  readonly wet: XZ
  readonly half: number
  readonly rise: number
  readonly stone: boolean
  readonly arch: { center: number; left: number; right: number; halfTop: number; tread: number }

  constructor(readonly deck: Deck) {
    const p = deck.p?.length ? deck.p : [deck.a, deck.b]
    this.pts = p.filter((v, i) => !i || dist(v, p[i - 1]) > 1e-5)
    const sides: XZ[] = []
    for (let i = 1; i < this.pts.length; ++i) {
      const a = this.pts[i - 1],
        b = this.pts[i],
        l = dist(a, b)
      sides.push([(a[1] - b[1]) / l, (b[0] - a[0]) / l])
      this.lengths.push(this.lengths[i - 1] + l)
    }
    this.length = this.lengths.at(-1)!
    for (let i = 0; i < this.pts.length; i++) {
      const u = sides[i - 1] ?? sides[0] ?? [0, 1],
        v = sides[i] ?? u
      const k = Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1])
      this.offsets.push([(u[0] + v[0]) / k, (u[1] + v[1]) / k])
    }
    this.half = deck.width * 0.5
    this.stone = deck.style === 'stone' || deck.id === STONE_ID
    this.rise = deck.rise ?? (this.stone ? 1.78 : 0.36)
    const known = banks[deck.id]
    this.wet = known && known[1] <= this.length + 0.25 ? known : [this.length * 0.16, this.length * 0.84]
    // Shangyi: 13.32 m stonework. The mapped OSM feature also includes a dry path.
    const halfSpan = Math.min(6.66, this.length / 2)
    const mid = (this.wet[0] + this.wet[1]) / 2
    const center = clamp(mid, halfSpan, this.length - halfSpan)
    const halfTop = Math.min(0.8, halfSpan * 0.24)
    this.arch = {
      center,
      left: center - halfSpan,
      right: center + halfSpan,
      halfTop,
      tread: (halfSpan - halfTop) / 12,
    }
  }

  height(s: number): number {
    if (s <= 0 || s >= this.length) return BASE
    if (this.stone) {
      const a = this.arch,
        d = Math.min(s - a.left, a.right - s)
      if (d < 0) return BASE
      return BASE + (this.rise * Math.min(12, Math.floor(d / a.tread + 1e-9) + 1)) / 12
    }
    return BASE + this.rise * Math.sin((Math.PI * s) / this.length) ** 2
  }

  toWorld([s, y, offset]: XYZ): XYZ {
    let i = 0
    while (i + 2 < this.lengths.length && s > this.lengths[i + 1]) i++
    const t = (s - this.lengths[i]) / (this.lengths[i + 1] - this.lengths[i])
    const a = this.pts[i],
      b = this.pts[i + 1]
    const u = this.offsets[i],
      v = this.offsets[i + 1]
    return [
      lerp(a[0] + u[0] * offset, b[0] + v[0] * offset, t),
      y,
      lerp(a[1] + u[1] * offset, b[1] + v[1] * offset, t),
    ]
  }

  cuts(a: number, b: number, spacing: number): number[] {
    const out: number[] = [a]
    for (const end of [...this.lengths.filter(x => x > a + 1e-5 && x < b - 1e-5), b]) {
      const start = out.at(-1)!
      const count = Math.max(1, Math.ceil((end - start) / spacing))
      for (let i = 1; i <= count; i++) out.push(lerp(start, end, i / count))
    }
    return out
  }
}

export function alignment(d: Deck): Alignment {
  let result = cache.get(d)
  if (!result) {
    result = new Alignment(d)
    cache.set(d, result)
  }
  return result
}

/** Absolute roadway height used by walking, route overlays and the mesh generator. */
export function deckHeight(d: Deck, t: number): number {
  if (t <= 0 || t >= 1 || !Number.isFinite(t)) return BASE
  const line = alignment(d)
  return line.height(t * line.length)
}

const axes = new Set(['w1013082420', 'w1013082422'])
const islands = new Set(['w838958906', 'w838958908'])

/** Shared render/collision dimensions. Leave the ends of every crossing open. */
export function railPlan(line: Alignment) {
  const { deck, length: L, half: W, wet } = line
  const city = deck.style === 'city'
  const plaza = (deck.id === 'guanghua' || deck.style === 'plaza') && W >= 14.8
  const walk = deck.style === 'citywalk' || (city && W <= 1.56)
  const axis = axes.has(deck.id),
    grove = islands.has(deck.id)
  const foot = deck.style === 'pedestrian' && !grove
  const margin = axis ? 2.17 : grove ? 1.9 : 1.55
  const wave = deck.id === 'w131648536'
  const start = plaza ? L * 0.205 : wave ? L * 0.158 : Math.max(0.22, wet[0] - margin)
  const end = plaza ? L * 0.905 : wave ? L * 0.839 : Math.min(L - 0.22, wet[1] + margin)
  const first = start >= 0.62 ? start - 0.4 : start + 0.53
  const last = L - end >= 0.62 ? end + 0.4 : end - 0.53
  return { city, plaza, walk, foot, axis, grove, start, end, first, last }
}

/** Return only solid rails, lamp bases and bollards, never whole deck polygons. */
export function bridgeObstacles(decks: Deck[]): XZ[][] {
  const out: XZ[][] = []
  for (const d of renderDecks(decks)) {
    const line = alignment(d),
      L = line.length,
      W = line.half
    if (L < 0.5 || W <= 0) continue
    const plan = railPlan(line)
    const xz = (s: number, z: number): XZ => {
      const [x, , v] = line.toWorld([s, 0, z])
      return [x, v]
    }
    const strip = (a: number, b: number, l: number, r: number) => {
      if (b <= a) return
      const cuts = line.cuts(a, b, Infinity)
      out.push([...cuts.map(s => xz(s, l)), ...cuts.reverse().map(s => xz(s, r))])
    }
    const round = (s: number, z: number, radius: number) => {
      const ring: XZ[] = []
      for (let i = 0; i < 8; ++i) {
        const theta = ((i + 0.5) * Math.PI) / 4
        ring.push(xz(s + radius * Math.cos(theta), z + radius * Math.sin(theta)))
      }
      out.push(ring)
    }
    for (const side of [-1, 1]) {
      if (line.stone) {
        const z = (W - 0.101) * side
        strip(line.arch.left, line.arch.right, z - 0.139, z + 0.139)
        continue
      }
      const narrow = plan.city || plan.walk || plan.plaza
      const offset = narrow ? 0.105 : plan.foot ? 0.23 : 0.15
      const z = side * (W - offset)
      const w = narrow ? 0.11 : 0.155
      const ext = narrow ? 0.062 : plan.foot ? 0.022 : 0.155
      strip(plan.start - ext, plan.end + ext, z - w, z + w)
      if (plan.plaza) {
        const n = Math.floor(L / 1.94)
        for (let i = 0; i < n; ++i) round(((i + 0.5) * L) / n, 8.76 * side, 0.079)
        const v = (W - 0.49) * side
        for (const f of [0.3, 0.78]) strip(f * L - 0.22, f * L + 0.22, v - 0.22, v + 0.22)
      } else if (!narrow && !plan.grove && !plan.foot) {
        const lamps = plan.axis ? [plan.first, plan.last] : [side < 0 ? plan.first : plan.last]
        for (const s of lamps) round(s, (W - 0.201) * side, 0.138)
      }
    }
  }
  return out
}

/**
 * The east perimeter dual carriageway is traced as two 12-m-wide ways only
 * 7.7 m apart. Join their outer edges once to avoid two overlapping pavements.
 */
export function renderDecks(decks: Deck[]): Deck[] {
  const a = decks.find(x => x.id === 'w130799674')
  const b = decks.find(x => x.id === 'w1346830572')
  if (!a || !b || dist(a.a, b.b) >= (a.width + b.width) / 2) return decks
  const mid = (x: XZ, y: XZ): XZ => [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2]
  const aa = mid(a.a, b.b),
    bb = mid(a.b, b.a)
  const side = (p: XZ, q: XZ) =>
    Math.abs((p[0] - q[0]) * (bb[1] - aa[1]) - (p[1] - q[1]) * (bb[0] - aa[0])) / dist(aa, bb)
  const width = (a.width + b.width + side(a.a, b.b) + side(a.b, b.a)) / 2
  return [
    ...decks.filter(d => d !== a && d !== b),
    {
      ...a,
      a: aa,
      b: bb,
      p: [aa, bb],
      width,
      divided: true,
    },
  ]
}
