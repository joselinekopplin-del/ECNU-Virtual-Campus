/**
 * Foreign Languages. A five-level spine, southwest round entrance hall,
 * narrow connector and lower southeast annex share the surveyed footprint.
 */
import {
  T,
  Wall,
  banner,
  building,
  canopy,
  curtain,
  entryDoors,
  facade,
  handrail,
  linearRoof,
  localRings,
  narrowLights,
  rhythm,
  roofCoping,
  sash,
  seams,
  service,
  stair,
  strips,
  utilityRoom,
} from './base.ts'
import type { Craft, FacultyPlace, Ring } from './base.ts'

export function languagePlan(place: FacultyPlace) {
  const [p] = localRings(place)
  if (p.length !== 23) throw new Error('Foreign Languages survey corners changed')
  const main = [p[0], ...p.slice(7, 15), p[22]]
  const east = p.slice(1, 7),
    drum = p.slice(14)
  const link = [p[0], p[1], p[6], p[7]]
  return { p, main, east, drum, link }
}
type Plan = ReturnType<typeof languagePlan>

/** Thin outer ring along the round hall. Interpolation stays on each facet. */
function curvedBand(c: Craft, r: Ring, lo: number, hi: number, back: number, front: number, col: number) {
  for (let j = 0; j < r.length - 1; j++) {
    const w = facade(c, r, j)
    w.trim(-0.071, w.length + 0.097, lo, hi, back, front, col, 'stone')
  }
}
function capCurve(points: Ring): Ring {
  const ring: Ring = []
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)],
      p1 = points[i],
      p2 = points[i + 1],
      p3 = points[Math.min(i + 2, points.length - 1)]
    for (let j = 0; j < 5; j++) {
      const t = j / 5
      const axis = (d: number) =>
        0.5 *
        (2 * p1[d] +
          (p2[d] - p0[d]) * t +
          (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t +
          (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t)
      ring.push([axis(0), axis(1)])
    }
  }
  ring.push(points[points.length - 1])
  return ring
}

function roundEntry(c: Craft, pn: Plan) {
  const { drum, p } = pn,
    curve = capCurve(drum)
  const H = 13.149
  const face = new Wall(c, p[15], p[17])
  const L = face.length,
    f = 0.663
  const lower = [
    p[14],
    p[15],
    face.p(0.667, -0.061),
    face.p(0.667, -1.778),
    face.p(L - 0.611, -1.778),
    face.p(L - 0.611, -0.077),
    ...p.slice(17),
  ]
  c.solid(lower, -0.112, 9.327, 0xbbbeb8, 'stone', T.panel)
  // The high window band and the low slotted windows on the curved wall
  // are separate from the flat recessed portal below.
  c.solid(curve, 9.333, H - 0.384, T.milk, 'stone', 0xadb0ab)
  roofCoping(c, curve, H - 0.383, 0.338, 0.191, T.trim, T.milk)
  const high = [...curve]
  for (let j = 0; j < high.length - 1; j++) {
    const w = facade(c, high, j)
    for (const y of [10.093, 11.83]) w.panel(0, w.length, y, y + 0.017, 0.019, 0xb8bab3)
    if (j % 2 === 0) w.panel(0, 0.016, 9.421, H - 0.28, 0.026, 0xb7b9b2)
    if (j % 5 >= 1 && j % 5 <= 3) {
      w.panel(-0.019, w.length + 0.015, 10.574, 11.065, 0.047, T.deep, 'metal')
      w.panel(0.028, w.length - 0.032, 10.622, 11.018, 0.062, 0x637d89, 'glass', 0.716, 1.067)
    }
  }
  const sides = capCurve(p.slice(17))
  for (let j = 0; j < sides.length - 1; j++) {
    const w = facade(c, sides, j)
    if (j < 4 || j >= 19) {
      w.panel(-0.013, w.length + 0.037, 0.393, 9.271, 0.073, T.milk, 'stone')
    } else {
      w.panel(-0.024, w.length + 0.021, 0.412, 9.278, 0.092, 0x567785, 'glass', 0.743, 1.115)
      w.panel(-0.034, 0.046, 0.456, 9.241, 0.15, T.rail, 'metal')
      for (const y of [3.916, 7.381]) w.trim(0, w.length, y, y + 0.443, 0.079, 0.276, T.milk, 'stone')
    }
  }
  curvedBand(c, sides, 9.091, 9.61, -0.103, 0.359, T.milk)
  for (let j = 0; j <= 20; j += 4) {
    const a = sides[j],
      b = sides[Math.min(sides.length - 1, j + 1)]
    c.box(...a, 0.476, 0.578, 0.319, 9.227, T.milk, 'stone', Math.atan2(b[1] - a[1], b[0] - a[0]))
  }
  // Vertical gold characters on the west-side pier at the entrance.
  face.box(-0.102, 1.743, 0.038, 9.566, -0.247, 0.488, T.white)
  face.box(L - 1.472, L + 0.174, 0.039, 9.544, -0.229, 0.491, T.white)
  banner(face, 3.409, 4.307, 0.854, '外语学院', 0.821, 0.548, 0xc8a666)
  for (const y of [0.493, 2.202, 4.098, 5.96, 7.819, 9.392]) {
    face.panel(-0.104, 1.738, y, y + 0.024, 0.501, 0xb6b8b4)
    face.panel(L - 1.472, L + 0.169, y, y + 0.022, 0.504, 0xb6b8b4)
  }
  const doors = new Wall(c, face.p(1.59, -1.706), face.p(L - 1.314, -1.706))
  doors.panel(0, doors.length, 0.594, 8.769, 0.081, T.shade, 'glass')
  entryDoors(doors, doors.length / 2, doors.length - 0.149, f, 3.141, 0.159, 4, T.frame)
  face.box(1.612, L - 1.399, 4.269, 5.398, -1.843, 0.15, T.mist)
  face.box(1.606, L - 1.377, 6.623, 7.753, -1.841, 0.077, T.milk)
  face.panel(1.789, L - 1.608, 5.429, 6.525, -0.334, T.glass, 'glass', 0.72, 1.18)
  for (let j = 0; j < 6; j++) {
    const u = 1.791 + ((L - 3.422) * j) / 5
    face.trim(u - 0.033, u + 0.033, 5.433, 6.582, -0.34, -0.238, T.frame)
  }
  canopy(face, 1.41, L - 1.237, 4.234, 1.118, -1.314)
  face.box(1.36, L - 1.25, 8.96, 9.581, -1.819, 0.391, T.milk)
  face.box(1.683, L - 1.396, -0.033, f, -1.724, -0.75, T.stone)
  stair(new Wall(c, face.p(1.681, -0.792), face.p(L - 1.397, -0.792)), 0.067, f, 1.248, 4, T.stone)
  const stepSide = facade(c, p, 14)
  curtain(stepSide, 0.476, 9.123, 2, {
    glass: 0x4c666d,
    spandrel: 0x67767b,
    frame: T.frame,
    accent: T.trim,
    bay: 1.627,
  })
  stepSide.trim(0.013, 0.417, 0.135, 9.267, 0, 0.405, T.milk, 'stone')
  handrail(
    c,
    stepSide.p(0.682, 0.11),
    stepSide.p(stepSide.length - 0.012, 0.12),
    0.172,
    f,
    0.914,
    1.528,
    T.rail,
    3,
  )
  if (c.detail) {
    const hatch = new Wall(c, p[22], p[14])
    linearRoof(hatch, H - 0.382, 5.46, 10.205, 4.634, 0.788)
  }
}

function longWing(c: Craft, pn: Plan, H: number) {
  const { p, main } = pn
  const front = facade(c, p, 11),
    L = front.length
  const a = 24.015,
    b = 33.719,
    base = 0.787
  const entry: Ring = [
    ...main.slice(0, 6),
    front.p(a),
    front.p(a, -2.921),
    front.p(b, -2.921),
    front.p(b),
    ...main.slice(6),
  ]
  c.solid(entry, -0.101, 4.414, T.milk, 'stone', T.panel)
  building(c, main, [], H, T.lintel, 4.415, true, true)
  const top = H - 0.741
  const part = (u: number, v: number) => new Wall(c, front.p(u), front.p(v))
  rhythm(part(0.948, a - 0.454), top, 5, { gap: 0.418, count: 6, pale: true, grid: true })
  rhythm(part(b + 0.393, L - 1.107), top, 5, { gap: 0.473, count: 8, pale: true, grid: true })
  const portal = new Wall(c, front.p(a, -2.853), front.p(b, -2.853))
  entryDoors(portal, portal.length / 2, 6.587, base, 3.161, 0.118, 6, T.frame)
  canopy(front, a - 0.263, b + 0.264, 4.197, 0.649, -2.823)
  front.box(a, b, 0.07, base, -2.911, -1.782, T.stone)
  stair(new Wall(c, front.p(a + 0.078, -1.792), front.p(b - 0.08, -1.792)), 0.08, base, 1.757, 5, T.panel, [
    0.113,
    b - a - 0.281,
  ])
  curtain(part(a, b), 4.555, top, 4, { glass: 0x658393, frame: T.frame, bay: 2.032, spandrel: 0x77888b })
  const west = facade(c, p, 12)
  seams(west, 0.437, H - 0.666, 0.017, 0xb2bab5, 1.352, 1.796, 0.011)
  for (let k = 0; k < 4; k++) {
    const y = 1.862 + 4.046 * k
    sash(west, west.length * 0.318, west.length * 0.537, y + 0.914, 0.468, 0.047, 0x5e7781, 3, k)
    sash(west, west.length * 0.603, west.length * 0.719, y, 1.665, 0.042, 0x567078, 1, k + 2)
  }
  const side = facade(c, p, 13)
  curtain(new Wall(c, side.a, side.p(3.684)), 0.762, top, 5, {
    bay: 1.618,
    glass: 0x627e8d,
    frame: 0x364752,
    spandrel: 0x667886,
    noRibs: true,
  })
  strips(new Wall(c, side.p(4.242), side.b), top, 5, 1)
  // The south classroom elevation is seen from across the small canal.
  const south = facade(c, p, 22)
  curtain(south, 0.748, 15.961, 4, {
    bay: 2.528,
    frame: 0x4c5f69,
    glass: 0x698795,
    accent: 0xabb9ba,
    spandrel: 0x7d9092,
    ledge: 0.098,
  })
  south.trim(0, south.length, 15.925, 16.301, 0.042, 0.446, T.white, 'stone')
  rhythm(south, top, 1, { ground: 16.211, count: 7, gap: 0.789, ratio: 0.451, pale: true })
  for (let i = 0; i <= 4; i++) {
    const u = (south.length * i) / 4
    south.trim(u - 0.169, u + 0.161, 0.287, 16.298, 0.111, 0.475, T.lintel, 'stone')
  }
  for (const i of [7, 10]) narrowLights(facade(c, p, i), top, 5, 2)
  const roofY = H - 0.462
  utilityRoom(front, roofY, 16.074, 6.352, 5.316, 3.369, 1.644)
  utilityRoom(front, roofY, 48.443, 6.989, 7.713, 4.078, 1.388)
  service(front, roofY, 34.036, 6.215, 4, 2.227)
  linearRoof(front, roofY, 20.921, 31.461, 6.262, 1.303)
  front.box(3.692, 61.527, roofY + 0.01, roofY + 0.117, -3.117, -2.578, T.panel, 'metal')
}

function annex(c: Craft, pn: Plan) {
  const { p, east, link } = pn
  const h = 12.997
  building(c, east, [], h, T.mist)
  const f = facade(c, p, 1),
    rear = facade(c, p, 5)
  rhythm(f, h - 0.71, 3, { grid: true, count: 7, gap: 0.226, ratio: 0.621, pale: true })
  rhythm(rear, h - 0.691, 3, { count: 6, gap: 0.282, ratio: 0.535, pale: true, cornice: true })
  for (const j of [2, 3]) narrowLights(facade(c, p, j), h - 0.61, 3, j === 2 ? 2 : 3)
  utilityRoom(f, h - 0.462, 19.288, 5.616, 4.583, 2.416, 1.39)
  if (c.detail) service(f, h - 0.462, 6.372, 4.536, 3)
  c.solid(link, 0.041, 11.66, 0x596c75, 'metal', 0x829298)
  for (const i of [0, 2]) {
    const w = facade(c, link, i)
    curtain(w, 0.331, 11.468, 3, { glass: 0x577783, frame: 0x4d5d64, bay: 2.236, ledge: 0.108 })
    w.trim(0, w.length, 11.466, 11.702, 0.033, 0.181, T.white, 'stone')
    handrail(c, w.a, w.b, 11.702, 11.702, 0.914, 2.149, T.rail, 2)
  }
}

export function buildLanguage(c: Craft, place: FacultyPlace) {
  const p = languagePlan(place)
  longWing(c, p, place.height)
  annex(c, p)
  roundEntry(c, p)
}
