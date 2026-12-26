import type { Point } from '../../data'
import { Alignment, clamp } from '../bridges/alignment'

/** Crossings of the two OSM road axes and the surface railway. All heights are in metres. */
export const BASE_Y = 0.085
export const LOW_Y = -2.24
export const PORTAL = 3.68
export const SOFFIT = 2.365
export const TRACK_BED = 2.91
export const WEST_X = -403.47506834855
export const EAST_X = -52.03042188583
export const MAIN_LIMITS = [-708.8, 261.9]

/** Alignment vertices are from the same OSM snapshot as the road bake.
 * The east south end stops before the east-west junction w293675412.
 */
export class Passage {
  readonly axis: Alignment
  readonly length: number
  readonly halfCut: number
  readonly center: Point
  constructor(
    readonly id: string,
    readonly pts: Point[],
    readonly centerS: number,
    readonly half: number,
    readonly west: boolean,
  ) {
    this.axis = new Alignment({
      id,
      p: pts,
      a: pts[0],
      b: pts.at(-1)!,
      width: 2 * half,
      rise: 0,
      style: 'underpass',
    })
    this.length = this.axis.length
    this.halfCut = half + 0.22
    this.center = this.point(centerS, 0)
  }

  point(s: number, t: number): Point {
    const [x, , z] = this.axis.toWorld([s, 0, t])
    return [x, z]
  }

  ring(s0: number, s1: number, left: number, right: number): Point[] {
    const stations = this.axis.cuts(s0, s1, Infinity)
    return [...stations.map(s => this.point(s, left)), ...stations.reverse().map(s => this.point(s, right))]
  }

  /** Reject projected points beyond the open ends. The floor never extends under
   * the adjacent river bridge or past the junction into the flat side street. */
  project(point: Point): { s: number; offset: number } {
    const [x, z] = point
    let s = 0,
      offset = 0,
      best = Infinity
    for (let i = 0; i + 1 < this.pts.length; i++) {
      const [a, b] = this.pts[i],
        [c, d] = this.pts[i + 1]
      const len = this.axis.lengths[i + 1] - this.axis.lengths[i]
      const dx = (c - a) / len,
        dz = (d - b) / len
      const t = (x - a) * dx + (z - b) * dz
      const lateral = (z - b) * dx - (x - a) * dz
      // Invert the same lateral mitres used by Alignment.toWorld at the east bend.
      const dot = ([u, v]: Point) => u * dx + v * dz
      const ka = dot(this.axis.offsets[i]),
        kb = dot(this.axis.offsets[i + 1])
      const f = (t - lateral * ka) / (len + lateral * (kb - ka))
      const local = f * len
      const distance2 = lateral ** 2 + (local - clamp(local, 0, len)) ** 2
      if (local >= 0 && local <= len && Math.abs(lateral) <= this.halfCut + 0.03)
        return { s: this.axis.lengths[i] + local, offset: lateral }
      if (distance2 >= best) continue
      best = distance2
      s = this.axis.lengths[i] + local
      offset = lateral
    }
    return { s, offset }
  }

  height(s: number): number {
    const d = s - this.centerS
    const run = (d < 0 ? this.centerS : this.length - this.centerS) - PORTAL
    const t = clamp((Math.abs(d) - PORTAL) / run, 0, 1)
    // A constant central grade and short, C1 parabolic transitions at both ends.
    const k = 0.084
    const grade = t < k ? (t * t) / (2 * k) : t > 1 - k ? 1 - k - (1 - t) ** 2 / (2 * k) : t - k / 2
    return LOW_Y + ((BASE_Y - LOW_Y) * grade) / (1 - k)
  }

  get cut(): Point[] {
    return this.ring(0, this.length, -this.halfCut, this.halfCut)
  }
}

export const passages = [
  new Passage(
    'w541887456',
    [
      [-405.75, -395.24],
      [-401.06, -360.77],
    ],
    16.87407432802,
    3.0,
    true,
  ),
  new Passage(
    'w131648496',
    [
      [-54.23, -447.75],
      [-50.95, -417.38],
      [-51.075, -411.79],
    ],
    Math.hypot(EAST_X + 54.23, -427.3837843514 + 447.75),
    5.1,
    false,
  ),
]

export function underpassHeight(point: Point): number | undefined {
  const [x, z] = point
  if (z < -450 || z > -358 || x < -412 || x > -44) return
  for (const p of passages) {
    if (Math.abs(x - p.center[0]) > 9.5) continue
    const hit = p.project(point)
    if (hit.s >= -1e-5 && hit.s <= p.length + 1e-5 && Math.abs(hit.offset) < p.halfCut)
      return p.height(hit.s)
  }
}

function segmentDistance([x, z]: Point, [u, v]: Point, [a, b]: Point): number {
  const dx = a - u,
    dz = b - v
  const t = clamp(((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1), 0, 1)
  return Math.hypot(x - u - t * dx, z - v - t * dz)
}

const outlines = passages.map(p => p.cut)

/** Closest horizontal distance to either portal or ramp. Zero on its floor. */
export function underpassDistance(point: Point): number {
  if (underpassHeight(point) !== undefined) return 0
  let d = Infinity
  for (const poly of outlines)
    for (let i = 0; i < poly.length; ++i) {
      d = Math.min(d, segmentDistance(point, poly[i], poly[(i + 1) % poly.length]))
    }
  return d
}

export function mainLine(x: number, z: number): boolean {
  return Math.abs(z + 434.63 + x * 0.1394) < 20
}

/** The rail embankment returns to grade before the city-road level crossings. */
export function grade(x: number, z: number): number {
  if (!mainLine(x, z)) return 0.074
  const t = clamp(Math.min((x + 711) / 193, (265 - x) / 185), 0, 1)
  return 0.074 + (TRACK_BED - 0.074) * t * t * (3 - 2 * t)
}

/** Export as GeoJSON-style polygon coordinate arrays, without GeoJSON wrappers. */
export function underpassSource(rail: Point[][]) {
  const cuts = outlines.map(r => [r])
  const reserves = passages.map(p => [p.ring(-1.25, p.length + 1.25, -p.half - 1.28, p.half + 1.28)])
  for (const path of rail)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      if (!mainLine(a[0], a[1]) || !mainLine(b[0], b[1])) continue
      if (Math.max(a[0], b[0]) < MAIN_LIMITS[0] || Math.min(a[0], b[0]) > MAIN_LIMITS[1]) continue
      const axis = new Alignment({ id: 'strip', a, b, width: 12, rise: 0, style: 'landscape' })
      const at = (s: number, r: number): Point => {
        const p = axis.toWorld([s, 0, r])
        return [p[0], p[2]]
      }
      reserves.push([
        [at(-0.3, -6.35), at(-0.3, 6.35), at(axis.length + 0.3, 6.35), at(axis.length + 0.3, -6.35)],
      ])
    }
  return { cuts, reserves }
}
