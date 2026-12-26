import { bounds, contains, distance, segment, clamp } from './data'
import type { Campus, Point, Poly, Place, Deck, Landscape } from './data'
import { deckHeight } from './scene/bridges/alignment'
import { waterfrontHeight, waterfrontObstacles } from './scene/bridges/waterfront-plan'
import { bridgeObstacles } from './scene/bridges/alignment'
import { getSportsObstacles } from './scene/athletics'
import { getAdministrationParkingObstacles } from './scene/administration/plan'
import { offset } from './data'
import { underpassHeight } from './scene/railway/plan'
import { railObstacles } from './scene/railway/track'
type Rect = ReturnType<typeof bounds>
interface Footprint {
  r: Poly
  height: number
  place?: Place
  box: Rect
}
interface Span {
  d: Deck
  p: Point[]
  sum: number[]
  box: Rect
}
const within = (p: Point, b: Rect, m: number) =>
  p[0] >= b.xmin - m && p[0] <= b.xmax + m && p[1] >= b.zmin - m && p[1] <= b.zmax + m
export class Spatial {
  private grid = new Map<number, Footprint[]>()
  private rivers: { r: Poly; box: Rect }[] = []
  private spans: Span[] = []
  private key(x: number, z: number) {
    return 512 * Math.floor(x / 48) + Math.floor(z / 48)
  }
  constructor(public campus: Campus) {
    for (const p of campus.buildings) for (const r of p.solids || p.rings) this.add(r, p.height, p)
    for (const r of campus.water) this.rivers.push({ r, box: bounds(r[0]) })
    for (const d of campus.decks) {
      const p = d.p || [d.a, d.b],
        sum = [0]
      for (let i = 1; i < p.length; i++) sum.push(sum[i - 1] + distance(p[i], p[i - 1]))
      this.spans.push({ d, p, sum, box: bounds(p) })
    }
  }
  addSite(land: Landscape) {
    const campus = this.campus
    for (const r of getSportsObstacles(campus.fields)) this.add([r as Point[]], 3.2)
    for (const r of bridgeObstacles(campus.decks)) this.add([r], 1.2)
    for (const r of railObstacles(campus.rail)) this.add([r], 3.54)
    for (const r of waterfrontObstacles()) this.add([r], 1.15)
    const admin = campus.buildings.find(b => b.profile === 'admin')!
    for (const r of getAdministrationParkingObstacles(admin)) this.add([r as Point[]], 1.7)
    const circle = (x: number, z: number, r: number, h: number, n = 8) => {
      this.add(
        [
          Array.from(
            { length: n },
            (_, i) =>
              [x + r * Math.cos((i * Math.PI * 2) / n), z + r * Math.sin((i * Math.PI * 2) / n)] as Point,
          ),
        ],
        h,
      )
    }
    // Street-level obstructions. Keep planted crowns outside the collision radius.
    for (const [x, z] of land.lamps) circle(x, z, 0.14, 6.1)
    for (const [k, x, z, a] of land.props) {
      const w = k === 'bench' ? 1 : k === 'bin' ? 0.46 : 0.13,
        d = k === 'sign' ? 0.13 : 0.26
      this.add(
        [
          [
            offset([x, z], a, -w, -d),
            offset([x, z], a, w, -d),
            offset([x, z], a, w, d),
            offset([x, z], a, -w, d),
          ],
        ],
        k === 'sign' ? 2.6 : 0.95,
      )
    }
    for (const [x, z, h, w, species] of land.trees)
      if (species !== 5) circle(x, z, Math.min(0.25, w * 0.025), h * 0.46, 5)
    circle(81.3, -143.7, 6.93, 1.54, 32)
    for (let side of [-1, 1]) {
      const c = offset([1.6, -138.4], -0.69, 3.06 * side, 0)
      this.add(
        [
          [
            [0.55, 0.61],
            [-0.55, 0.61],
            [-0.55, -0.61],
            [0.55, -0.61],
          ].map(([x, z]) => offset(c, -0.69, x, z)),
        ],
        7.4,
      )
    }
  }
  add(r: Poly, h: number, place?: Place) {
    const box = bounds(r[0]),
      obj = { r, height: h, box, place }
    for (let x = Math.floor((box.xmin - 1) / 48); x <= Math.floor((box.xmax + 1) / 48); x++)
      for (let z = Math.floor((box.zmin - 1) / 48); z <= Math.floor((box.zmax + 1) / 48); z++) {
        const key = x * 512 + z
        if (!this.grid.has(key)) this.grid.set(key, [])
        this.grid.get(key)!.push(obj)
      }
  }
  at(p: Point, height = 0, rad = 0.34) {
    const items = this.grid.get(this.key(p[0], p[1]))
    if (!items) return undefined
    for (const f of items) {
      if (height > f.height + 1.4 || !within(p, f.box, rad)) continue
      if (contains(p, f.r)) return f
      if (rad > 0)
        for (const r of f.r)
          for (let i = 0, j = r.length - 1; i < r.length; j = i++)
            if (segment(p, r[j], r[i]).d <= rad) return f
    }
    return undefined
  }
  bridge(p: Point, margin = 0.35) {
    let y = waterfrontHeight(p)
    for (const s of this.spans) {
      if (!within(p, s.box, s.d.width / 2)) continue
      let best = Infinity,
        along = 0
      for (let i = 1; i < s.p.length; i++) {
        const hit = segment(p, s.p[i - 1], s.p[i])
        if (hit.d < best) {
          best = hit.d
          along = s.sum[i - 1] + hit.t * (s.sum[i] - s.sum[i - 1])
        }
      }
      if (best > s.d.width * 0.5 - margin) continue
      const total = s.sum.at(-1)!
      if (along <= 0 || along >= total) continue
      y = Math.max(y || 0, deckHeight(s.d, clamp(along / total)))
    }
    return y
  }
  water(p: Point) {
    return this.rivers.some(t => within(p, t.box, 0.02) && contains(p, t.r))
  }
  ground(p: Point) {
    return underpassHeight(p) ?? this.bridge(p, 0.04) ?? 0.09
  }
  legal(p: Point, h = 0) {
    if (
      h < 1 &&
      (!contains(p, this.campus.walkBoundary) || (this.water(p) && this.bridge(p) === undefined))
    )
      return false
    return Math.abs(p[0]) < 1070 && Math.abs(p[1]) < 1070 && !this.at(p, h)
  }
  step(start: Point, delta: Point, h = 0): Point {
    // Substep fast and diagonal motions; use the free component to slide along a wall.
    const n = Math.max(1, Math.ceil(Math.hypot(...delta) / 0.22))
    let [x, z] = start,
      dx = delta[0] / n,
      dz = delta[1] / n
    for (let i = 0; i < n; i++) {
      if (this.legal([x + dx, z + dz], h)) {
        x += dx
        z += dz
      } else if (dx && this.legal([x + dx, z], h)) x += dx
      else if (dz && this.legal([x, z + dz], h)) z += dz
      else break
    }
    return [x, z]
  }
}
