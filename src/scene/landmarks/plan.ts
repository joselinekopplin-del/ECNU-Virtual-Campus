/**
 * Local metric plans for the reconstructed landmarks.
 * Both collision and render geometry use this module. X east, Z south.
 * The source extents reference OSM and the ECNU campus plans in docs/LANDMARKS.md.
 */
export type LandmarkKind = 'library' | 'physics' | 'southgate' | 'westgate' | 'optics' | 'union' | 'xiayu'
export type LandmarkContext = {
  rings: number[][][]
  center: number[]
  height: number
  lod: 0 | 1
  angle: number
}
export type P = [number, number]
export type Ring = P[]

const tau = 2 * Math.PI
export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]]
export const mul = (a: P, s: number): P => [a[0] * s, a[1] * s]
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]]
export const len = (a: P): number => Math.hypot(...a)
export const span = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1])
export const unit = (a: P): P => mul(a, 1 / (len(a) || 1))
export const normal = (a: P): P => [-a[1], a[0]]
export const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const plus = (a: P, b: P, s: number): P => [a[0] + s * b[0], a[1] + s * b[1]]
export const dir = (a: number): P => [Math.cos(a), Math.sin(a)]
export const angleOf = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0])
export const rot = (a: P, rad: number): P => [
  a[0] * Math.cos(rad) - a[1] * Math.sin(rad),
  a[1] * Math.cos(rad) + a[0] * Math.sin(rad),
]

export function rect(x0: number, z0: number, x1: number, z1: number): Ring {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}
export function circle(c: P, r: number, segments = 48): Ring {
  return Array.from({ length: segments }, (_, i) => plus(c, dir((i * tau) / segments), r))
}
export function ribbon(a: P, b: P, width: number): Ring {
  const v = mul(normal(unit(sub(b, a))), width / 2)
  return [sub(a, v), sub(b, v), add(b, v), add(a, v)]
}
export function area(points: Ring) {
  let s = 0
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    s += points[j][0] * points[i][1] - points[j][1] * points[i][0]
  }
  return s * 0.5
}
export function bezier(a: P, b: P, c: P, d: P, count: number): Ring {
  return Array.from({ length: count + 1 }, (_, i): P => {
    const u = i / count,
      t = 1 - u
    return add(add(mul(a, t ** 3), mul(b, 3 * t * t * u)), add(mul(c, 3 * t * u * u), mul(d, u ** 3)))
  })
}

/** Calibrated facade directions used independently of polygon winding or point order. */
export function axis(kind: LandmarkKind | 'admin', ctx: LandmarkContext): number {
  if (kind === 'library' || kind === 'physics') return -0.317
  if (kind === 'optics') return 0
  return ctx.angle
}
export function toWorld(kind: LandmarkKind, ctx: LandmarkContext, p: P): P {
  const [x, z] = rot(p, axis(kind, ctx))
  return [x + ctx.center[0], z + ctx.center[1]]
}

/**
 * Relate labelled corners to their closest raw survey vertex, even if an OSM
 * processor simplified, rotated or reversed the polygon. Preserve the anchor
 * for inserted architectural details. Source coordinates are never displaced.
 */
function snap(ctx: LandmarkContext, azimuth: number, ring: number, anchors: Ring): Ring {
  const raw = (ctx.rings[ring] ?? []).map(p => rot([p[0] - ctx.center[0], p[1] - ctx.center[1]], -azimuth))
  return anchors.map(a => {
    let best = a,
      min = 1.25
    for (const p of raw) {
      const d = span(a, p)
      if (d < min) {
        min = d
        best = p
      }
    }
    return best
  })
}

export const towerRadius = 17.65
export function libraryPlan(ctx: LandmarkContext) {
  const skirt = snap(ctx, -0.317, 1, [
    [65.3, -46.1],
    [49.5, -58.3],
    [30.4, -58.7],
    [14.3, -55.6],
    [-0.1, -50.6],
    [3.4, -90],
    [52.7, -89.3],
    [100.7, -82.9],
    [97.8, 8.6],
    [67.8, -11.5],
    [70.3, -24.7],
    [66.3, -33.7],
  ])
  // Fit the curved courtyard wall through the OSM endpoints and the inside bend.
  const curved = [
    ...bezier(skirt[9], [71.7, -35.4], [68.4, -54.2], skirt[1], 12),
    ...bezier(skirt[1], [33.3, -60.7], [17.2, -57.1], skirt[4], 14).slice(1),
  ]
  const envelope: Ring = [skirt[4], skirt[5], skirt[6], skirt[7], skirt[8], ...curved.slice(0, -1)]
  // East entrance over the first-storey plinth, main flight faces the lawn.
  const podium: Ring = [
    [2.9, -58.4],
    [72.5, -62.6],
    [74.4, -9.1],
    [71.6, -2.3],
    [5, -2.3],
  ]
  const entrance: Ring = [
    [3.4, -57],
    [48.7, -63.3],
    [48.7, -29.8],
    [27.4, -20.3],
    [3.4, -31.9],
  ]
  const stairs = rect(27.2, -2.3, 58.1, 9.5)
  const tower = circle([0, 0], towerRadius + 0.5, 56)
  return { skirt, curved, envelope, podium, entrance, stairs, tower }
}

export function physicsPlan(ctx: LandmarkContext) {
  const p = snap(ctx, -0.317, 0, [
    [-2.9, 19.5],
    [-59.2, 38.2],
    [-65.9, 20.4],
    [-68.8, 19.7],
    [-72.6, 6.8],
    [-5.4, 5.3],
    [-5.6, -40.1],
    [3.2, -39.2],
    [3.8, -33.3],
    [9.6, -34.3],
    [9.7, -40.7],
    [45, -39.9],
    [44.5, -1],
    [2.4, 0.5],
    [2.2, 5.6],
    [46, 6.6],
    [50.5, 18.9],
    [41.2, 19.5],
    [41.5, 24.7],
    [10.8, 24.6],
    [8.9, 19.1],
  ])
  const hall: Ring = [p[3], p[4], p[5], p[14], p[15], p[16], p[17], p[20], p[0], p[2]]
  const wedge: Ring = [p[2], p[0], p[1]]
  const forebay: Ring = [p[20], p[17], p[18], p[19]]
  // Sharing junction vertices keeps the inner walks watertight after rounding.
  const nw = mix(p[8], p[13], 0.048),
    sw = mix(p[8], p[13], 0.77)
  const courtNorth: P = [12.4, -31.1],
    courtSouth: P = [35.2, -8.3]
  const corner = mix(sw, courtSouth, 0.442)
  const spine: Ring = [p[5], p[6], p[7], p[8], nw, sw, p[13], p[14]]
  // The ECNU plan shows an open light well. Split its low podium into a U.
  const annex: Ring = [
    p[8],
    p[9],
    p[10],
    p[11],
    p[12],
    p[13],
    sw,
    corner,
    courtSouth,
    [35.5, -31.6],
    courtNorth,
    nw,
  ]
  const link: Ring = [nw, courtNorth, [17.2, -21.8], corner, sw]
  const steps = rect(-2.5, 19.1, 8.7, 22.7)
  return { p, hall, wedge, forebay, spine, annex, link, steps }
}
export function opticsPlan(ctx: LandmarkContext) {
  const p = snap(ctx, 0, 0, [
    [-62.5, 24],
    [6.6, 27],
    [57.2, 24.9],
    [55.9, -33.6],
    [20.4, -31.1],
    [20.4, -21.4],
    [-60.5, -23.7],
  ])
  const a: Ring = [p[6], mix(p[6], p[5], 0.834), p[1], p[0]]
  const toe = mix(p[1], p[2], 0.282)
  const notch = mix(p[4], toe, 0.161)
  const join: Ring = [a[1], notch, toe, p[1]]
  const b: Ring = [p[4], p[3], p[2], toe]
  const court = rect(29.1, -12.2, 46.3, 4.1)
  const steps: Ring = [
    [-65.7, 20.1],
    [-65.3, 7.9],
    [-61.6, 8],
    [-62.15, 20.3],
  ]
  const buttress: Ring = [p[0], p[1], plus(p[1], [-0.05, 1], 1.3), plus(p[0], [-0.05, 1], 1.3)]
  return { p, a, join, b, court, steps, buttress }
}

export const WEST_ARCH_Z = -65
export const WEST_SIDES = [-1, 1] as const
export const SOUTH_TOWER = 37.5
export function southWing(sign: number): [P, P] {
  return [
    [SOUTH_TOWER * sign, 0],
    [54.5 * sign, 18.6],
  ]
}
/** Return the projected OSM outline with the documented starting corner first. */
function orderedPlan(ctx: LandmarkContext, first: P, next: P, expected: number): Ring {
  const raw = ctx.rings[0].map(([x, z]) => rot([x - ctx.center[0], z - ctx.center[1]], -ctx.angle))
  if (span(raw[0], raw[raw.length - 1]) < 0.006) raw.pop()
  const n = raw.length
  if (n !== expected)
    throw new Error('Landmark outline changed. Check the survey vertices against docs/LANDMARKS.md.')
  const d = raw.map(p => span(p, first))
  const i = d.indexOf(Math.min(...d))
  const direction = span(raw[(i + 1) % n], next) < span(raw[(i + n - 1) % n], next) ? 1 : -1
  return Array.from({ length: n }, (_, j) => raw[(i + j * direction + n) % n])
}

export function unionPlan(ctx: LandmarkContext) {
  const p = orderedPlan(ctx, [39.77, 44.49], [41.84, 27.03], 24)
  const d = unit(sub(p[22], p[23])),
    inside = normal(d)
  const length = span(p[23], p[22])
  const roof = (s: number, t: number): P => plus(plus(p[23], d, s), inside, t)
  return { p, d, inside, length, roof }
}

/** Fit the tall curved entrance wall through the five surveyed corners.
 * s is chainage in metres along the control polygon. */
export function xiayuPlan(ctx: LandmarkContext) {
  const p = orderedPlan(ctx, [20.85, -14.52], [10.89, -22.31], 18)
  const nodes = p.slice(8, 13),
    ds = [0]
  for (let i = 1; i < nodes.length; i++) ds.push(ds[i - 1] + span(nodes[i - 1], nodes[i]))
  const at = (s: number): P => {
    const i = s < ds[1] ? 0 : s < ds[2] ? 1 : s < ds[3] ? 2 : 3
    const a = nodes[i],
      b = nodes[i + 1],
      u = (s - ds[i]) / (ds[i + 1] - ds[i])
    const prev = i === 0 ? sub(mul(a, 2), b) : nodes[i - 1],
      next = i === 3 ? sub(mul(b, 2), a) : nodes[i + 2]
    const c1 = plus(a, sub(b, prev), 1 / 6),
      c2 = plus(b, sub(a, next), 1 / 6)
    const v = 1 - u
    return add(
      add(mul(a, v * v * v), mul(c1, 3 * v * v * u)),
      add(mul(c2, 3 * v * u * u), mul(b, u * u * u)),
    )
  }
  const a = at(21.2),
    b = at(29.3),
    d = unit(sub(b, a)),
    n = normal(d)
  const stairs: Ring = [
    plus(plus(a, d, -0.27), n, -0.4),
    plus(plus(b, d, 0.27), n, -0.4),
    plus(plus(b, d, 0.27), n, 10.45),
    plus(plus(a, d, -0.27), n, 10.45),
  ]
  return { p, at, ds, a, b, d, n, stairs }
}

export function localFootprints(kind: LandmarkKind, ctx: LandmarkContext): Ring[] {
  if (kind === 'union') return [unionPlan(ctx).p]
  if (kind === 'xiayu') {
    const plan = xiayuPlan(ctx)
    return [plan.p, plan.stairs]
  }
  if (kind === 'library') {
    const { envelope, podium, tower, stairs } = libraryPlan(ctx)
    return [envelope, podium, tower, stairs]
  }
  if (kind === 'physics') {
    const { hall, wedge, forebay, spine, annex, link, steps } = physicsPlan(ctx)
    return [hall, wedge, forebay, spine, annex, link, steps]
  }
  if (kind === 'optics') {
    const { a, join, b, court, steps, buttress } = opticsPlan(ctx)
    const [q, r, s, t] = court
    return [
      a,
      join,
      [b[0], b[1], r, q],
      [b[1], b[2], s, r],
      [b[2], b[3], t, s],
      [b[3], join[1], b[0], q, t],
      steps,
      buttress,
    ]
  }
  if (kind === 'westgate') {
    const solids = [rect(-7.0, -0.5, 7.0, 1.6)]
    for (const side of WEST_SIDES) {
      for (const [lo, hi] of [
        [2.3, 4.15],
        [7.95, 9.6],
      ]) {
        solids.push(rect(side * lo, WEST_ARCH_Z - 1.3, side * hi, WEST_ARCH_Z + 1.3))
      }
      solids.push(rect(side * 18.5, -3.2, side * 26.5, 3.2))
    }
    return solids
  }
  const solids: Ring[] = [rect(-16.4, -0.6, 16.4, 1.3)]
  for (const side of WEST_SIDES) {
    const [a, b] = southWing(side)
    solids.push(circle(a, 5.3, 28), ribbon(a, b, 2.46))
  }
  return solids
}

export function getLandmarkFootprints(kind: LandmarkKind, ctx: LandmarkContext): number[][][] {
  return localFootprints(kind, ctx).map(r => r.map(p => toWorld(kind, ctx, p)))
}
