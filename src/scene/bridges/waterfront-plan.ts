import { Alignment, clamp, type XZ } from './alignment'

// Axis fixed by the OSM bank between the road bridge and the Student Centre footbridge.
// U increases downstream toward the southeast. V increases toward the laboratory side.
export const BANK_ORIGIN: XZ = [-99.85, -266.5]
const len = Math.hypot(110.8, 89)
const tx = 110.8 / len,
  tz = 89 / len
export const bankWorld = ([u, v]: XZ): XZ => [
  BANK_ORIGIN[0] + u * tx - v * tz,
  BANK_ORIGIN[1] + u * tz + v * tx,
]
export function bankLocal([x, z]: XZ): XZ {
  const dx = x - BANK_ORIGIN[0],
    dz = z - BANK_ORIGIN[1]
  return [dx * tx + dz * tz, -dx * tz + dz * tx]
}

export const bankLine = new Alignment({
  id: 'bank-reference',
  a: BANK_ORIGIN,
  b: bankWorld([205, 0]),
  width: 2.5,
  rise: 0,
  style: 'landscape',
})
export const WAVE_ID = 'w131648536'
export const CAFE_LEVEL = 0.123
export const SMALL_LEVEL = 0.112
export const PLAZA_LEVEL = 0.128
export const TREE: XZ = [154.4, -28.65]

export function rectangle(left: number, right: number, low: number, high: number): XZ[] {
  return [
    [left, low],
    [left, high],
    [right, high],
    [right, low],
  ]
}

export function sampled(n: number, fn: (t: number) => XZ): XZ[] {
  return Array.from({ length: n + 1 }, (_, i) => fn(i / n))
}
export function polar(base: XZ, radius: number, t: number): XZ {
  return [base[0] + radius * Math.cos(t), base[1] + radius * Math.sin(t)]
}
export function towards(a: XZ, b: XZ, t: number): XZ {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

// XZ outlines for the surrounding vegetation generator.
export function waterfrontReserve(): XZ[][] {
  const local: XZ[][] = [
    rectangle(18, 74, -8.5, 6),
    [
      [151, -7],
      [158, -11],
      [174, -9],
      [180, 6],
      [174, 10],
      [158, 10],
      [151, 5],
    ],
    rectangle(144.6, 164, -34.5, -25.1),
  ]
  return local.map(r => r.map(bankWorld))
}

export const bedSpans: XZ[] = [
  [22.6, 30.8],
  [33.7, 57.9],
  [60.8, 69.6],
]
export const terraceTables = [24.3, 29.04, 35.83, 41.65, 47.94, 54.86, 62.6, 67.94]
export const steles = [31.62, 39.0, 52.2, 64.0]
export const frontEdge = (u: number) => -6.24 - 1.89 * (1 - ((u - 46) / 26) ** 2)
export const tableV = (u: number) => -4.44 - 0.45 * (1 - ((u - 46) / 26) ** 2)
export const raised = (u: number) => CAFE_LEVEL + 0.24 * clamp(Math.min(u - 18, 74 - u) / 4, 0, 1)
export const cafeOuter = (f: number): XZ => [20 + 52 * f, frontEdge(20 + 52 * f)]

/** Gently bowed cantilevered landing at the three-way bend, near Daxia Road. */
export function smallArc(t: number, offset = 0): XZ {
  const p = 1 - t
  const mix = (a: number, b: number, c: number, d: number) =>
    p * p * p * a + 3 * p * p * t * b + 3 * p * t * t * c + t * t * t * d
  const u = mix(159, 165, 172, 176),
    v = mix(-7.8, -9.35, -5.79, 3.4)
  const a = 6 * p * p + 14 * t * p + 4 * t * t
  const b = -1.55 * p * p + 7.12 * t * p + 9.19 * t * t
  const n = Math.hypot(a, b)
  return [u - (b * offset) / n, v + (a * offset) / n]
}
export const smallInner = (f: number): XZ => smallArc(f, 4.8)
export const landingStairs = (t: number, fraction: number): XZ => {
  const [u, v] = smallInner(0.046 + t * 0.37)
  // Intersect the stepping stones with the near edge of sakura-walk. At U=161
  // the mapped path has a bend, so the two edges have different lengths.
  const side = u - 0.22 * (8.72 - v) < 161 ? 4 / 15 : 4 / 9
  const edge = 10 + (u - 161) * side - 1.275 * Math.hypot(1, side)
  const run = (fraction * (edge - v + 0.058)) / (1 + 0.22 * side)
  return [u - 0.22 * run, v + run]
}
export function plazaArc(f: number, off = 0): XZ {
  const a = Math.PI * f
  return [154.4 - (9.27 - off) * Math.cos(a), -32.29 + (6.55 - off) * Math.sin(a)]
}
export const seatRuns: XZ[] = [
  [0.044, 0.335],
  [0.656, 0.969],
]

const porch = sampled(36, f => smallArc(f)).concat(sampled(36, smallInner).reverse())
const court = sampled(36, f => plazaArc(f))
const stairWalk = Array.from({ length: 7 }, (_, j) => {
  const first = (0.02 + j * 1.32) / 8.82
  return {
    y: 0.131 - 0.005 * j,
    outline: [
      landingStairs(0, first),
      landingStairs(1, first),
      landingStairs(1, first + 0.88 / 8.82),
      landingStairs(0, first + 0.88 / 8.82),
    ],
  }
})
export { stairWalk }
function inside(u: number, v: number, ring: XZ[]): boolean {
  let contained = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x, y] = ring[i],
      [xx, yy] = ring[j]
    if (v < y !== v < yy && u < x + ((xx - x) * (v - y)) / (yy - y)) contained = !contained
  }
  return contained
}

/** Supplements the main bridge surface test, since the timber landings overhang the water. */
export function waterfrontHeight(point: XZ): number | undefined {
  if (point[0] < -100 || point[0] > 60 || point[1] < -280 || point[1] > -130) return
  const [u, v] = bankLocal(point)
  if (u >= 18 && u <= 74 && v >= -8.2 && v <= 6) {
    const high = raised(u)
    if (v >= 5.4) return CAFE_LEVEL + ((high - CAFE_LEVEL) * (6 - v)) / 0.6
    if (v >= -1.66) return high
    if (u < 20 || u > 72 || v < frontEdge(u)) return
    if (v < -2.86) return CAFE_LEVEL
    return CAFE_LEVEL + ((high - CAFE_LEVEL) * (1 + Math.floor((v + 2.86) / 0.3))) / 4
  }
  if (u > 152 && u < 178 && v > -9 && v < 11) {
    if (inside(u, v, porch)) return SMALL_LEVEL
    for (const step of stairWalk) if (inside(u, v, step.outline)) return step.y
  }
  if (u > 145 && u < 164 && v > -34.5 && v < -25) {
    if ((u > 145.13 && u < 163.67 && v <= -32.29) || inside(u, v, court)) return PLAZA_LEVEL
  }
}

function along(path: XZ[], width: number): XZ[] {
  const side = (q: number) =>
    path.map((v, i): XZ => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(i + 1, path.length - 1)]
      const du = b[0] - a[0],
        dv = b[1] - a[1],
        scale = (q * width) / Math.hypot(du, dv)
      return [v[0] - dv * scale, v[1] + du * scale]
    })
  return [...side(1), ...side(-1).reverse()]
}

/** Solid ground-level footprints only. Pavilion roof grids clear the public walkway. */
export function waterfrontObstacles(): XZ[][] {
  const obstacles: XZ[][] = []
  const rail = (chain: XZ[], half = 0.106) => obstacles.push(along(chain, half))
  rail(sampled(36, cafeOuter))
  for (const x of [20, 72])
    rail([
      [x, frontEdge(x)],
      [x, -2.86],
    ])
  rail(sampled(24, f => smallArc(f)))
  for (const t of [0, 1]) rail([smallArc(t), smallInner(t)])
  for (const [s, t] of bedSpans) obstacles.push(rectangle(s, t, -2.87, -1.49))
  for (const u of terraceTables)
    obstacles.push(rectangle(u - 1.12, u + 1.12, tableV(u) - 0.57, tableV(u) + 0.57))
  for (const s of steles.slice(1)) obstacles.push(rectangle(s - 0.78, s + 0.78, 3.65, 4.31))
  obstacles.push(rectangle(24.64, 33.38, 3.51, 5.82))
  for (const [s, t] of seatRuns)
    rail(
      sampled(12, f => plazaArc(s + f * (t - s), 0.38)),
      0.38,
    )
  obstacles.push(sampled(23, f => polar(TREE, 1.676, 2 * Math.PI * f)).slice(0, -1))
  return obstacles.map(p => p.map(bankWorld))
}
