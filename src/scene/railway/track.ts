import * as T from 'three'
import type { Point } from '../../data'
import { Alignment, type XYZ } from '../bridges/alignment'
import { Bridge, Fabric, type Surface } from '../bridges/fabric'
import { EAST_X, grade, MAIN_LIMITS, mainLine, passages, SOFFIT, TRACK_BED, WEST_X } from './plan'

const approach = 4.82
const intersections = [WEST_X, EAST_X]
const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
const isClose = (u: Point, v: Point) => distance(u, v) < 0.04
const plate = 0x5d6362
const granite = 0xb9b8b2
const gauge = 1.435
const head = 0.071
const railCenter = (gauge + head) / 2

// Nine source ways consist of one through track and an unrelated outlying curve.
// Preserve the original shape while eliminating duplicates precisely at shared nodes.
function gather(rail: Point[][]): Point[][] {
  const queue = rail.filter(line => line.length >= 2).map(line => line.slice())
  const chains: Point[][] = []
  while (queue.length) {
    const q = queue.pop()!
    for (;;) {
      const k = queue.findIndex(
        p =>
          isClose(p[0], q.at(-1)!) ||
          isClose(p.at(-1)!, q.at(-1)!) ||
          isClose(p[0], q[0]) ||
          isClose(p.at(-1)!, q[0]),
      )
      if (k < 0) break
      const p = queue.splice(k, 1)[0]
      if (isClose(p[0], q.at(-1)!)) q.push(...p.slice(1))
      else if (isClose(p.at(-1)!, q.at(-1)!)) q.push(...p.reverse().slice(1))
      else if (isClose(p[0], q[0])) q.unshift(...p.reverse().slice(0, -1))
      else q.unshift(...p.slice(0, -1))
    }
    if (q[0][0] > q.at(-1)![0]) q.reverse()
    chains.push(q)
  }
  return chains
}

type Segment = [number, number]
type Installation = { x: number; center: number; half: number; isRiver: boolean }
interface Track {
  axis: Alignment
  site: Segment | null
  openings: Installation[]
  crossings: Segment[]
  knots: number[]
}

/** Station at an east coordinate on the monotonic campus line. */
function roadStation(axis: Alignment, x: number) {
  if (x <= axis.pts[0][0]) return 0
  for (let i = 1; i < axis.pts.length; i++) {
    const a = axis.pts[i - 1][0],
      b = axis.pts[i][0]
    if (x <= b) return axis.lengths[i - 1] + ((axis.lengths[i] - axis.lengths[i - 1]) * (x - a)) / (b - a)
  }
  return axis.length
}

function inclusions(track: Track): Segment[] {
  if (!track.site) return []
  const blocks: Segment[] = []
  let s = track.site[0]
  for (const o of track.openings) {
    if (o.isRiver) continue
    if (o.center - o.half > s) blocks.push([s, o.center - o.half])
    s = o.center + o.half
  }
  if (s < track.site[1]) blocks.push([s, track.site[1]])
  return blocks
}

function tracks(rail: Point[][]): Track[] {
  const results: Track[] = []
  for (const [i, p] of gather(rail).entries()) {
    const axis = new Alignment({
      id: 'rail-' + i,
      a: p[0],
      b: p.at(-1)!,
      p,
      width: 6,
      rise: 0,
      style: 'railway',
    })
    const onCampusLine = p.some(q => mainLine(...q))
    const at = (x: number) => roadStation(axis, x)
    const bounds: Segment = [at(MAIN_LIMITS[0]), at(MAIN_LIMITS[1])]
    const site = onCampusLine && bounds[1] - bounds[0] > 0.5 ? bounds : null
    const openings: Installation[] = []
    if (site) {
      for (const [j, x] of intersections.entries()) {
        if (x < p[0][0] || x > p.at(-1)![0]) continue
        openings.push({ x, center: at(x), half: passages[j].half + 0.41, isRiver: false })
      }
      // w130800061, next to the Xuelin opening, is the railway over the water.
      if (p[0][0] <= -379.78 && p.at(-1)![0] >= -360.73) {
        const a = at(-379.78),
          b = at(-360.73)
        openings.push({ x: -370.255, center: 0.5 * (a + b), half: (b - a) * 0.5, isRiver: true })
      }
      openings.sort((a, b) => a.center - b.center)
    }
    // Outside the school, allow the rails to sit flush in the asphalt at mapped
    // level crossings. Stations on the outer curve cannot be inferred from X alone.
    const crossings: Segment[] = []
    if (onCampusLine)
      for (const [a, b] of [
        [-1085.8, -1048.6],
        [-742, -712.6],
        [279.2, 308.8],
      ]) {
        const s = at(a),
          e = at(b)
        if (e > s) crossings.push([s, e])
      }
    if (!onCampusLine)
      for (const [x, radius] of [
        [-821.3, 7.75],
        [-587.72, 6],
        [-544.29, 8.36],
      ]) {
        const k = p.findIndex(pt => Math.abs(pt[0] - x) < 0.04)
        if (k >= 0) crossings.push([axis.lengths[k] - radius, axis.lengths[k] + radius])
      }
    const knots = [...axis.lengths, ...crossings.flat(), ...(site ?? [])]
    for (const [a, b] of crossings) for (const d of [3.5, 9, 14.5, 18]) knots.push(a - d, b + d)
    for (const o of openings) knots.push(o.center - o.half, o.center + o.half)
    if (site) for (let s = site[0]; s < site[1]; s += 9.2) knots.push(s)
    const points = knots
      .filter(s => s >= 0 && s <= axis.length)
      .sort((a, b) => a - b)
      .filter((s, i, all) => !i || s - all[i - 1] > 1e-4)
    results.push({ axis, site, openings, crossings, knots: points })
  }
  return results
}

export function railObstacles(rail: Point[][]): Point[][] {
  const out: Point[][] = []
  // Logical solids for both ramp walls. The underpass centre and both ends stay open.
  for (const p of passages)
    for (const side of [-1, 1]) {
      const c = side * (p.half + 0.144)
      out.push(p.ring(0.08, p.length - 0.08, c - 0.173, c + 0.173))
    }
  for (const t of tracks(rail)) {
    const at = (s: number, r: number): Point => {
      const [x, , z] = t.axis.toWorld([s, 0, r])
      return [x, z]
    }
    for (const [a, b] of inclusions(t)) {
      // Split long barriers so that camera collision culling uses small grid cells.
      const xs = t.axis.cuts(a, b, 45)
      for (let i = 1; i < xs.length; i++) {
        const s = xs[i - 1],
          e = xs[i],
          w = approach + 0.12
        out.push([at(s, -w), at(e, -w), at(e, w), at(s, w)])
      }
    }
  }
  return out
}

function height(t: Track, s: number) {
  const [x, , z] = t.axis.toWorld([s, 0, 0])
  const base = grade(x, z)
  let nearest = Infinity
  for (const [a, b] of t.crossings) nearest = Math.min(nearest, Math.max(a - s, 0, s - b))
  if (nearest >= 18) return base
  // The sleepers disappear into the road slab before the level crossing.
  // The rail head is continuous with the flush 0.084 m steel insert in the road.
  const f = nearest / 18
  return -0.18 + (base + 0.18) * f * f * (3 - 2 * f)
}
const checkAt = (s: number, k: Segment) => s >= k[0] && s <= k[1]
const cityGap = (s: number, track: Track) => track.crossings.some(q => checkAt(s, q))
const bar = (
  b: Bridge,
  a: number,
  c: number,
  low: number,
  high: number,
  floor: number,
  end: number,
  thickness: number,
  color: number,
  kind: Surface,
  caps = 0,
) => b.prism(a, c, low, high, floor, end, floor + thickness, end + thickness, color, kind, caps)

function embankment(b: Bridge, a: number, c: number, u: number, v: number, onSite: boolean) {
  const toe = onSite ? approach - 0.059 : 2.89
  const ka = Math.max(0.014, u - 0.39),
    kc = Math.max(0.014, v - 0.39)
  bar(b, a, c, -1.778, 1.778, u - 0.16, v - 0.16, 0.16, 0x8e867a, 'asphalt')
  for (const side of [-1, 1]) {
    const plane = (
      near: number,
      far: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      tint: number,
      kind: Surface,
    ) => {
      const p: XYZ[] = [
        [a, y0, side * near],
        [a, z0, side * far],
        [c, z1, side * far],
        [c, y1, side * near],
      ]
      b.face(kind, tint, side === 1 ? p : p.reverse())
    }
    plane(1.778, 2.41, u, v, ka, kc, 0x847c71, 'asphalt')
    plane(2.41, toe, ka, kc, 0.009, 0.009, onSite ? 0x78824b : 0x777362, 'concrete')
  }
}

function wall(b: Bridge, a: number, c: number, u: number, v: number) {
  const y0 = Math.max(2.04, u + 0.58),
    y1 = Math.max(2.04, v + 0.58)
  for (const sign of [-1, 1]) {
    const z = sign * approach
    b.prism(a, c, z - 0.108, z + 0.108, -0.16, -0.16, y0, y1, 0xc5c5ba, 'concrete', 0)
    bar(b, a, c, z - 0.139, z + 0.139, y0 - 0.035, y1 - 0.035, 0.118, 0x8c9187, 'concrete')
    if (b.detail) {
      bar(b, a, c, z - 0.129, z + 0.129, -0.036, -0.036, 0.405, 0x8b8677, 'concrete')
      bar(b, a, c, z - 0.119, z + 0.119, y0 - 0.394, y1 - 0.394, 0.047, 0xafb1a4, 'concrete')
    }
  }
}

function trackBed(b: Bridge, a: number, c: number, u: number, v: number, embedded: boolean): void {
  for (const side of [-1, 1]) {
    const z = railCenter * side
    if (embedded) {
      bar(b, a, c, z - 0.085, z + 0.085, 0.054, 0.054, 0.018, 0x383d40, 'metal')
      bar(b, a, c, z - head / 2, z + head / 2, 0.071, 0.071, 0.013, 0x9e9c90, 'metal')
      continue
    }
    if (b.detail) {
      bar(b, a, c, z - 0.078, z + 0.078, u + 0.095, v + 0.095, 0.024, 0x614a3b, 'metal')
      bar(b, a, c, z - 0.016, z + 0.016, u + 0.114, v + 0.114, 0.108, 0x685042, 'metal')
      bar(b, a, c, z - head / 2, z + head / 2, u + 0.215, v + 0.215, 0.049, 0xaaa79e, 'metal')
    } else {
      bar(b, a, c, z - 0.059, z + 0.059, u + 0.096, v + 0.096, 0.168, 0x756254, 'metal')
    }
  }
}

/** Equipment on both municipal and campus rail alignments. The only extruded
 * openings in campus ground are for the pedestrian/cycle and shared underpasses. */
function crossing(b: Bridge, o: Installation): void {
  const a = o.center - o.half,
    c = o.center + o.half
  const W = o.isRiver ? 2.532 : 3.189
  const bottom = o.isRiver ? 1.89 : SOFFIT
  // Underside of the slab never descends below the modelled clearance.
  b.box(a - 0.05, c + 0.05, -W, W, bottom + 0.086, TRACK_BED, 0x868579)
  for (const side of [-1, 1]) {
    const z = side * (W - 0.117)
    b.box(a, c, z - 0.097, z + 0.097, bottom, TRACK_BED - 0.047, plate, 'metal')
    b.box(a, c, z - 0.153, z + 0.153, bottom - 0.012, bottom + 0.084, 0x636b6a, 'metal')
    b.box(a, c, z - 0.159, z + 0.159, TRACK_BED - 0.111, TRACK_BED + 0.108, granite)
    // Slim open guard railing over both ramps and the separate river opening.
    for (const y of [0.5, 1.127])
      b.box(a, c, z - 0.033, z + 0.033, TRACK_BED + y, TRACK_BED + y + 0.066, 0x697270, 'metal')
    const count = Math.ceil((c - a) / 1.67)
    for (let k = 0; k <= count; k++) {
      const s = a + (k * (c - a)) / count
      b.box(
        s - 0.046,
        s + 0.046,
        z - 0.046,
        z + 0.046,
        TRACK_BED + 0.055,
        TRACK_BED + 1.158,
        0x5e6663,
        'metal',
      )
      if (b.detail)
        b.box(
          s - 0.047,
          s + 0.047,
          z - 0.126,
          z + 0.126,
          bottom + 0.078,
          TRACK_BED - 0.067,
          0x747875,
          'metal',
        )
    }
    for (const x of [a, c]) {
      const q = x === a ? a - 0.354 : c + 0.354
      if (side < 0)
        b.box(
          q - 0.344,
          q + 0.344,
          -W - 0.04,
          W + 0.04,
          o.isRiver ? -1.85 : -0.23,
          TRACK_BED + 0.02,
          0x97998b,
        )
      // Return the long enclosure along the edges of the public opening.
      const lo = Math.min(side * W, side * (approach + 0.17)),
        hi = Math.max(side * W, side * (approach + 0.17))
      b.box(q - 0.395, q + 0.395, lo, hi, -0.24, TRACK_BED + 0.62, 0xb8b8ad)
      b.box(q - 0.429, q + 0.429, lo - 0.05, hi + 0.05, TRACK_BED + 0.61, TRACK_BED + 0.726, 0x8f9189)
    }
  }
  if (o.isRiver) {
    for (const x of [o.center - 4.81, o.center + 4.81]) {
      b.box(x - 0.429, x + 0.429, -W + 0.14, W - 0.14, -1.98, bottom + 0.156, 0x9e9e91)
      b.box(x - 0.628, x + 0.628, -W + 0.06, W - 0.06, bottom - 0.172, bottom + 0.118, 0x797c72)
    }
  }
}

class Hardware {
  readonly ties: T.Matrix4[] = []
  readonly fasteners: T.Matrix4[] = []
  private readonly matrix = new T.Matrix4();

  *append(t: Track, near: boolean): Generator<void> {
    const steps = Math.ceil(t.axis.length / (near ? 0.638 : 1.116))
    for (let k = 0; k < steps; k++) {
      if (k % 188 === 187) yield
      const s = (t.axis.length * (k + 0.5)) / steps
      if (cityGap(s, t)) continue
      const [x, , z] = t.axis.toWorld([s, 0, 0])
      const [dx, , dz] = t.axis.toWorld([s + 0.07, 0, 0])
      const y = height(t, s)
      this.matrix.makeRotationY(-Math.atan2(dz - z, dx - x))
      this.ties.push(this.matrix.clone().setPosition(x, y + 0.037, z))
      if (!near || !t.openings.some(o => Math.abs(o.center - s) < 24)) continue
      for (const side of [-1, 1])
        for (const offset of [-0.102, 0.102]) {
          const [u, , v] = t.axis.toWorld([s, 0, side * railCenter + offset])
          this.fasteners.push(this.matrix.clone().setPosition(u, y + 0.137, v))
        }
    }
  }

  *attach(group: T.Group): Generator<void> {
    for (const [i, transforms] of [this.ties, this.fasteners].entries()) {
      if (!transforms.length) continue
      const g = i ? new T.BoxGeometry(0.106, 0.047, 0.065) : new T.BoxGeometry(0.244, 0.123, 2.533)
      const m = new T.MeshStandardMaterial({
        color: i ? 0x695648 : 0x97968c,
        roughness: 0.86,
        metalness: i ? 0.57 : 0,
      })
      const mesh = new T.InstancedMesh(g, m, transforms.length)
      mesh.name = i ? '钢轨扣件' : '混凝土轨枕'
      for (let j = 0; j < transforms.length; j++) {
        mesh.setMatrixAt(j, transforms[j])
        if (j % 1024 === 1023) yield
      }
      mesh.instanceMatrix.needsUpdate = true
      const bounds = new T.Box3(),
        temp = new T.Vector3()
      for (const matrix of transforms) bounds.expandByPoint(temp.setFromMatrixPosition(matrix))
      bounds.expandByScalar(i ? 0.09 : 1.35)
      mesh.boundingBox = bounds
      mesh.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
      mesh.receiveShadow = true
      group.add(mesh)
      group.userData.triangles += transforms.length * 12
      yield
    }
  }
}

export function* buildTrack(rail: Point[][], fabric: Fabric): Generator<void, Hardware> {
  const hardware = new Hardware()
  for (const t of tracks(rail)) {
    yield* hardware.append(t, fabric.near)
    const b = new Bridge(fabric, t.axis)
    for (let i = 1; i < t.knots.length; i++) {
      const s = t.knots[i - 1],
        e = t.knots[i],
        mid = (s + e) / 2
      const u = height(t, s),
        v = height(t, e)
      const local = !!t.site && checkAt(mid, t.site)
      const gap = t.openings.some(o => Math.abs(mid - o.center) < o.half)
      const embedded = cityGap(mid, t)
      if (!gap && !embedded) {
        embankment(b, s, e, u, v, local)
        if (local) wall(b, s, e, u, v)
      } else if (embedded) {
        bar(b, s, e, -2.65, 2.65, -0.014, -0.014, 0.077, 0x777876, 'asphalt')
      }
      trackBed(b, s, e, u, v, embedded)
      if (i % 10 === 9) yield
    }
    for (const o of t.openings) crossing(b, o)
    if (!t.site) continue
    const n = Math.ceil((t.site[1] - t.site[0]) / (b.detail ? 3.21 : 9.64))
    for (let i = 0; i <= n; i++) {
      const s = t.site[0] + ((t.site[1] - t.site[0]) * i) / n
      if (t.openings.some(o => Math.abs(s - o.center) < o.half + 0.46)) continue
      const y = Math.max(2.04, height(t, s) + 0.58)
      for (const sign of [-1, 1]) {
        const z = approach * sign
        b.box(s - 0.126, s + 0.126, z - 0.173, z + 0.173, -0.072, y + 0.131, 0xb1b1a7)
        if (b.detail) b.box(s - 0.177, s + 0.177, z - 0.201, z + 0.201, y + 0.091, y + 0.213, granite)
      }
      if (i % 20 === 19) yield
    }
  }
  return hardware
}
