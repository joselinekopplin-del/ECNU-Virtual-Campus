import type { P, Ring } from '../landmarks/plan.ts'
import { add, rot, rect, sub } from '../landmarks/plan.ts'

export type Building = { center: number[]; height: number; angle?: number; rings: number[][][][] }
export const TOWER: P = [130, 524.8]
export const ROUNDABOUT: P = [140.47, 543.89]
export const ARC_CENTER: P = [141.0245, 543.8947]
export const ENTRY_SLOPE = -0.011697
export const HEIGHT = 47.2
export const PARK_ORIGIN: P = [139.9, 609.3]
export const PARK_ANGLE = -0.31
const parkingBoundary: Ring = [
  [137.3, 591.3],
  [139.9, 609.3],
  [220.3, 583.5],
  [216.7, 566.6],
  [220.2, 566.2],
  [218.4, 549.3],
  [187.1, 552.7],
  [184.4, 561],
  [180.5, 567.8],
  [175.2, 574.9],
  [169.1, 581.5],
  [161.8, 586],
  [154.4, 589.1],
  [145.6, 591.3],
]
/** Clockwise, starting at the southern toe of the low wing.
 * Raw anchors match w288190701 in the project snapshot. In-between points
 * follow the fitted circular segment while retaining all observed corners. */
const control: Ring = [
  [153.5, 577.13],
  [156.24, 576.37],
  [165.84, 569.83],
  [172.85, 560.59],
  [176.53, 549.61],
  [176.51, 538.01],
  [172.78, 527.05],
  [165.72, 517.84],
  [156.09, 511.34],
  [144.88, 508.25],
  [132.79, 508.97],
  [121.62, 513.64],
  [112.65, 521.72],
  [106.86, 532.31],
  [106.48, 534.72],
  [153.5, 534.17],
]
const tau = 2 * Math.PI
export function localOffset(place: Building): P {
  return sub([place.center[0], place.center[1]], TOWER)
}
export function subdivision(a: P, b: P, count: number): Ring {
  const v = sub(a, ARC_CENTER),
    w = sub(b, ARC_CENTER)
  const from = Math.atan2(v[1], v[0]),
    to = Math.atan2(w[1], w[0])
  const delta = ((to - from + Math.PI * 3) % tau) - Math.PI
  const r0 = Math.hypot(...v),
    r1 = Math.hypot(...w)
  return Array.from({ length: count }, (_, i): P => {
    if (i === 0) return a
    const t = i / count,
      r = r0 + t * (r1 - r0),
      ang = from + delta * t
    return [ARC_CENTER[0] + r * Math.cos(ang), ARC_CENTER[1] + r * Math.sin(ang)]
  })
}
export function plan(place: Building) {
  const delta = localOffset(place)
  const raw = place.rings[0][0].map(p => sub([p[0], p[1]], delta))
  const vertices = control.map(([x, z]) => {
    const ref = raw.find(p => Math.hypot(p[0] - x, p[1] - z) < 0.55)
    return ref ?? ([x, z] as P)
  })
  const south = vertices[0],
    west = vertices[14],
    elbow = vertices[15]
  const joint: P = [elbow[0], 510.64]
  const low: Ring = [south],
    high: Ring = []
  for (let i = 1; i < 8; i++) low.push(...subdivision(vertices[i], vertices[i + 1], 6))
  low.push(vertices[8])
  high.push(...subdivision(joint, vertices[9], 5))
  for (let i = 9; i < 13; i++) high.push(...subdivision(vertices[i], vertices[i + 1], 6))
  high.push(vertices[13], west)
  const tower: Ring = [...high, elbow]
  const wing: Ring = [...low, joint, elbow]
  const shell: Ring = [...low, ...high, elbow]
  return { low, high, tower, wing, shell, south, west, elbow, joint }
}
export const primaryDoor: P = [130.2, 534.445]
export function front(u: number, v: number): P {
  return add(primaryDoor, rot([u, v], ENTRY_SLOPE))
}
export function inPark(x: number, z: number): P {
  return add(PARK_ORIGIN, rot([x, z], PARK_ANGLE))
}
export function rotatedBox(origin: P, w: number, d: number, a: number): Ring {
  return rect(-w / 2, -d / 2, w / 2, d / 2).map(p => add(origin, rot(p, a)))
}

export function getAdministrationSolids(place: Building): number[][][] {
  const delta = localOffset(place)
  const { shell } = plan(place)
  const stair: Ring = [front(-6.96, 0), front(6.96, 0), front(7.76, 4.35), front(-7.76, 4.35)]
  const wingStep = rect(150.26, 546.43, 153.5, 558.4)
  return [shell, stair, wingStep].map(r => r.map(p => add(p, delta)))
}
export function getAdministrationParking(place: Building): number[][] {
  const delta = localOffset(place)
  return parkingBoundary.map(p => add(p, delta))
}

export type Space = { id: number; p: P; yaw: number; accessible: boolean; model: number }
const occupied = new Map([
  [2, 1],
  [4, 2],
  [7, 3],
  [8, 1],
  [10, 2],
  [14, 3],
  [19, 2],
  [21, 1],
  [23, 2],
  [26, 2],
  [27, 1],
  [31, 3],
  [34, 1],
  [37, 1],
  [39, 2],
  [43, 3],
  [44, 1],
  [46, 3],
  [48, 2],
  [51, 1],
  [54, 1],
  [57, 3],
  [60, 2],
  [62, 1],
  [64, 3],
  [66, 1],
  [72, 2],
  [73, 1],
  [76, 3],
  [78, 1],
  [81, 2],
  [86, 1],
  [87, 3],
  [89, 3],
])
/** Nominal 2.43 m pitch and 5.20 m depth, grouped to the 2021 parking notice.
 * Parked vehicles are illustrative occupancy only, never live vacancy data. */
export function parkingSpaces(): Space[] {
  const rows: Space[] = []
  function row(count: number, x: number, z: number, angle: number, start: number, side = 1, step = 2.43) {
    for (let i = 0; i < count; i++) {
      const along = step * i,
        id = start + side * i
      const px = x - Math.sin(angle) * along,
        pz = z + Math.cos(angle) * along
      rows.push({
        id,
        p: inPark(px, pz),
        yaw: angle + PARK_ANGLE,
        accessible: id === 58 || id === 59,
        model: occupied.get(id) || 0,
      })
    }
  }
  row(6, 5.21, -14.12, 0.158, 1)
  row(5, 16.03, -11.64, 0.099, 11, -1)
  row(5, 21.52, -11.43, 0.099, 12)
  row(6, 32.4, -14.13, 0.096, 22, -1)
  row(7, 38.83, -16.15, 0.096, 23)
  row(9, 49.92, -21.12, 0.096, 38, -1)
  row(11, 55.74, -25.97, 0.096, 39)
  row(1, 66.98, -25.22, 0.096, 59)
  row(9, 66.64, -21.84, 0.096, 58, -1)
  row(10, 72.54, -23.56, 0.096, 60)
  row(7, 82.76, -16.05, 0.096, 76, -1, 2.412)
  row(3, 83.38, -20.64, -1.363, 77)
  row(8, 65.58, -35.85, -1.363, 90, -1)
  row(3, 86.08, -31.3, -1.363, 82, -1)
  return rows
}
export function getAdministrationParkingObstacles(place: Building): number[][][] {
  const delta = localOffset(place)
  return parkingSpaces()
    .filter(s => s.model)
    .map(s => rotatedBox(add(s.p, delta), 4.55, 1.88, s.yaw))
}
