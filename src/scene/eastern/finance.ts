/**
 * Law & Business Building. The five-storey slabs run in different directions.
 * A two-level entrance to the west and a narrow elevated passage on the east
 * retain the surveyed quadrilateral courtyard between them.
 */
import {
  T,
  Wall,
  building,
  canopy,
  curtain,
  entryDoors,
  facade,
  handrail,
  linearRoof,
  localRings,
  rhythm,
  roofCoping,
  sash,
  seams,
  service,
  stair,
  strips,
  utilityRoom,
  v3,
} from './base.ts'
import type { Craft, FacultyPlace } from './base.ts'

export function financePlan(place: FacultyPlace) {
  const [p, q] = localRings(place)
  if (p.length !== 12 || q.length !== 4) throw new Error('Law & Business survey corners changed')
  const north = [...p.slice(0, 6), q[2], q[3]]
  const south = [...p.slice(6), q[0], q[1]]
  const west = [p[5], p[6], q[1], q[2]]
  const east = [p[11], p[0], q[3], q[0]]
  return { p, q, north, south, west, east }
}
type Plan = ReturnType<typeof financePlan>

function lobby(c: Craft, { p, q, west }: Plan) {
  const w = facade(c, p, 5),
    L = w.length
  const a = L / 2 - 3.877,
    b = L / 2 + 3.877
  const lower = [w.a, w.p(a), w.p(a, -2.448), w.p(b, -2.448), w.p(b), w.b, q[1], q[2]]
  c.solid(lower, -0.178, 4.277, 0xb7bfbd, 'stone', 0xc6c6c0)
  c.solid(west, 4.279, 8.917, T.milk, 'stone', 0xbbb8ae)
  curtain(new Wall(c, w.p(0.014), w.p(a)), 0.461, 4.159, 1, {
    glass: 0x72878a,
    frame: T.rail,
    accent: T.trim,
    spandrel: 0x7c8b8a,
    bay: 1.914,
  })
  curtain(new Wall(c, w.p(b), w.p(L - 0.02)), 0.461, 4.159, 1, {
    glass: 0x72878a,
    frame: T.rail,
    accent: T.trim,
    spandrel: 0x7c8b8a,
    bay: 1.971,
  })
  for (const [u, v] of [
    [0.159, a - 0.084],
    [b + 0.117, L - 0.148],
  ])
    w.panel(u, v, 1.911, 2.014, 0.124, 0xac4550)
  const doors = new Wall(c, w.p(a, -2.411), w.p(b, -2.411))
  doors.panel(0, b - a, 0.827, 4.169, 0.054, T.glass, 'glass', 0.76, 1.17)
  entryDoors(doors, (b - a) / 2, b - a - 0.427, 0.834, 2.973, 0.108, 6, T.trim)
  doors.panel(0.289, b - a - 0.288, 1.919, 2.063, 0.229, 0xa83945)
  w.box(a, b, 0.114, 0.835, -2.437, -1.761, T.stone)
  stair(new Wall(c, w.p(a + 0.021, -1.774), w.p(b - 0.019, -1.774)), 0.078, 0.835, 1.741, 5, 0xd1cfc7)
  canopy(w, a - 1.332, b + 1.332, 4.129, 0.949, -2.22)
  // A much lighter glazed storey ties the tall wings together above the entry.
  w.trim(0, L, 4.289, 4.616, 0.021, 0.242, T.milk, 'stone')
  curtain(w, 4.597, 8.021, 1, {
    glass: 0x829295,
    frame: 0x647279,
    spandrel: 0x8c9998,
    bay: 1.745,
    noRibs: true,
  })
  w.trim(0, L, 7.989, 8.576, 0.024, 0.18, T.milk, 'stone')
  w.trim(0, L, 8.616, 8.913, 0.011, 0.127, 0xd4d6cf, 'stone')
  const back = facade(c, q, 1)
  curtain(back, 0.323, 8.517, 2, { glass: 0x76888a, frame: 0x647979, bay: 2.361, ledge: 0.216 })
  entryDoors(back, back.length / 2, 5.782, 0.271, 3.21, 0.191, 6, T.frame)
  handrail(c, w.a, w.b, 8.917, 8.917, 0.956, 1.966, T.rail, 4)
  handrail(c, back.a, back.b, 8.917, 8.917, 0.956, 1.986, T.rail, 4)
  // The diagonal divider is part of ECNU's 2021 bilingual sign system.
  const x = L - 2.351,
    width = 1.353
  w.box(x, x + width, 0.028, 2.623, 0.071, 0.224, 0xc2c3b8)
  const pos = (u: number, y: number) => v3(w.p(u, 0.235), y)
  c.face([pos(x, 0.058), pos(x + width, 0.058), pos(x + width, 1.158), pos(x, 0.141)], 0xaaa99d)
  w.label(x + 0.146, x + 1.049, 1.99, 2.325, 0.247, '法商楼', 0x3d4846)
  w.label(x + 0.144, x + 1.211, 1.789, 1.974, 0.247, 'Law & Business', 0x3d4846)
  w.label(x + 0.144, x + 0.807, 1.594, 1.773, 0.247, 'Building', 0x3d4846)
}

function endElevation(w: Wall, h: number, groups: number, accent = false) {
  const L = w.length
  const c = w.c
  const pitch = (h - 1.13) / 5
  w.panel(0.043, L - 0.039, 0.202, h - 0.563, 0.023, 0xd5d7d1, 'stone', 0.821, 1)
  for (let j = 0; j < 5; j++) {
    const y = 0.536 + j * pitch
    const sill = y + 0.849
    const width = (L - 1.55) / groups
    for (let i = 0; i < groups; i++) {
      const left = 0.782 + i * width
      const right = left + width
      sash(
        w,
        left + 0.119,
        right - 0.128,
        sill,
        pitch * 0.499,
        0.063,
        0x819599,
        Math.max(2, Math.round(width / 1.163)),
        i * 7 + j,
      )
    }
    w.trim(-0.032, L + 0.033, y - 0.066, y + 0.173, 0.032, accent ? 0.237 : 0.159, T.milk, 'stone')
    if (c.detail) {
      w.panel(0, L, y + 0.394, y + 0.411, 0.045, 0xb8b9b3)
      const slots = Math.round(L / 1.527)
      for (let i = 0; i < slots; i++) {
        const u = (i * L) / slots
        w.panel(u, u + 0.013, y + 0.166, sill - 0.08, 0.048, 0xb8bbb4)
        w.panel(u, u + 0.014, sill + pitch * 0.5 + 0.079, y + pitch - 0.118, 0.048, 0xb7b9b0)
      }
    }
  }
  const edge = accent ? 0.972 : 0.641
  for (const u of [0, L - edge]) {
    w.trim(u, u + edge, 0.231, h - 0.558, 0.039, 0.199, T.mist, 'stone')
    if (c.detail)
      for (let i = 0; i < 11; i++) {
        const y = 0.731 + (i * (h - 1.597)) / 11
        w.panel(u, u + edge, y, y + 0.014, 0.217, 0x9eaba4)
      }
  }
}

function north(c: Craft, pn: Plan, h: number) {
  building(c, pn.north, [], h, T.mist)
  const { p, q } = pn
  const outward = facade(c, p, 2)
  const L = outward.length
  const section = (a: number, b: number) => new Wall(c, outward.p(a), outward.p(b))
  // Long north side is divided by two inset stair-window bands.
  let index = 0
  for (const [a, b] of [
    [0.471, 19.231],
    [23.284, 48.843],
    [53.472, L - 0.561],
  ]) {
    rhythm(section(a, b), h - 0.659, 5, {
      count: [5, 7, 5][index++],
      pale: true,
      gap: 0.343,
      ratio: 0.491,
      grid: false,
      cornice: true,
    })
  }
  for (const [a, b] of [
    [19.516, 23.085],
    [49.214, 53.183],
  ]) {
    const frame = section(a, b)
    curtain(frame, 0.356, h - 0.739, 5, {
      glass: 0x62808a,
      frame: 0x50636a,
      accent: T.trim,
      bay: 1.713,
      noRibs: true,
    })
    frame.trim(-0.134, 0.091, 0.329, h - 0.342, 0.093, 0.493, T.lintel, 'stone')
    frame.trim(
      frame.length - 0.108,
      frame.length + 0.143,
      0.329,
      h - 0.342,
      0.093,
      0.493,
      T.lintel,
      'stone',
    )
  }
  const inside = facade(c, q, 2)
  rhythm(inside, h - 0.618, 5, {
    count: 12,
    grid: true,
    pale: true,
    ratio: 0.66,
    floorOffset: 0.151,
    panes: 3,
  })
  endElevation(facade(c, p, 3), h, 4, true)
  endElevation(facade(c, p, 1), h, 4)
  const flank = facade(c, p, 4)
  strips(flank, h - 0.715, 5, 1)
  const y = h - 0.462
  utilityRoom(outward, y, 20.87, 9.145, 5.715, 5.325, 1.471)
  utilityRoom(outward, y, 51.23, 9.847, 5.092, 5.35, 1.379)
  service(outward, y, 4.715, 6.594, 5)
  service(outward, y, 60.07, 10.151, 4)
  linearRoof(outward, y, 29.177, 44.82, 9.856, 1.217)
  if (c.detail) {
    outward.box(4.413, 68.22, y + 0.026, y + 0.146, -3.753, -3.427, 0xb7bbb5, 'metal')
    outward.box(15.071, 15.744, y + 0.012, y + 0.216, -12.415, -3.711, 0x9fa198, 'metal')
  }
}

function south(c: Craft, pn: Plan, h: number) {
  const { p, q, south: body } = pn
  const inner = facade(c, q, 0)
  const y = h - 0.462,
    lo = 0.561,
    pitch = (h - 1.209) / 5
  const cut = lo + pitch * 3
  const a = 28.637,
    b = 36.549,
    depth = 3.127
  const top = [...body.slice(0, 7), inner.p(a), inner.p(a, -depth), inner.p(b, -depth), inner.p(b), body[7]]
  c.solid(body, -0.1, cut, T.mist, 'stone', T.stone)
  c.solid(top, cut, y, T.mist, 'stone', T.roof, false)
  roofCoping(c, top, y, 0.37, 0.205, T.trim, T.milk)
  const segment = (l: number, r: number, z = 0) => new Wall(c, inner.p(l, z), inner.p(r, z))
  rhythm(segment(0.027, a - 0.05), h - 0.649, 5, {
    count: 7,
    grid: true,
    pale: true,
    ratio: 0.647,
    floorOffset: 0.149,
  })
  rhythm(segment(b + 0.05, inner.length - 0.033), h - 0.649, 5, {
    count: 5,
    grid: true,
    pale: true,
    ratio: 0.647,
    floorOffset: 0.149,
  })
  rhythm(segment(a, b), cut, 3, { count: 2, grid: true, pale: true, ratio: 0.641, floorOffset: 0.154 })
  const glazed = segment(a, b, -depth + 0.038)
  curtain(glazed, cut + 0.224, h - 0.745, 2, {
    glass: 0x6c8688,
    frame: T.frame,
    accent: T.trim,
    bay: 2.003,
    ledge: 0.086,
  })
  for (let j = 0; j < 2; j++) {
    const level = cut + j * pitch
    inner.box(a, b, level, level + 0.212, -depth + 0.054, 0.071, T.lintel)
    handrail(c, inner.p(a + 0.084), inner.p(b - 0.084), level + 0.21, level + 0.21, 0.882, 1.348, T.rail, 3)
  }
  inner.box(a, b, h - 0.882, h - 0.572, -depth, 0.053, T.lintel)
  const street = facade(c, p, 8)
  endElevation(street, h, 18)
  endElevation(facade(c, p, 7), h, 4, true)
  endElevation(facade(c, p, 9), h, 4)
  const flank = facade(c, p, 6)
  rhythm(flank, h - 0.625, 5, { count: 2, ratio: 0.462, panes: 2 })
  if (c.detail) {
    for (const u of [12.938, 39.671, 65.99, 79.114]) {
      street.trim(u - 0.167, u + 0.158, 0.399, h - 0.434, 0.15, 0.508, T.white, 'stone')
    }
  }
  utilityRoom(street, y, 14.721, 11.281, 6.581, 4.226, 1.64)
  utilityRoom(street, y, 70.81, 12.121, 8.582, 4.423, 1.741)
  linearRoof(street, y, 23.917, 58.174, 8.18, 1.133)
  service(street, y, 25.763, 15.232, 5, 2.194)
  service(street, y, 77.447, 6.053, 4, 2.315)
  street.box(5.429, 84.525, y + 0.015, y + 0.068, -4.213, -3.921, 0x90978e, 'metal')
}

/** Four-metre-wide east return over the garden. No infill across the court. */
function link(c: Craft, pn: Plan, h: number) {
  const { east } = pn
  const f = facade(c, east, 0),
    r = facade(c, east, 2)
  const levels = [4.473, 8.442, 12.462, 16.481]
  for (let j = 0; j < levels.length; j++) {
    const y = levels[j]
    c.solid(east, y - 0.292, y, T.trim, 'stone', T.panel)
    for (const w of [f, r]) {
      w.trim(0, w.length, y - 0.387, y - 0.028, 0.019, 0.206, T.milk, 'stone')
      if (j === levels.length - 1) handrail(c, w.a, w.b, y, y, 1.041, 1.871, T.rail, 3)
      else if (j === 0) handrail(c, w.a, w.b, y, y, 1.091, 1.881, T.rail, 3)
      else
        curtain(w, y + 0.036, levels[j + 1] - 0.349, 1, {
          glass: 0x64818a,
          frame: T.frame,
          accent: T.trim,
          bay: 2.391,
          noRibs: !c.detail,
        })
    }
  }
  for (let i = 0; i <= 4; i++) {
    for (const w of [f, r]) {
      const p = w.p(0.433 + ((w.length - 0.866) * i) / 4, -0.249)
      c.box(...p, 0.443, 0.529, 0.057, Math.min(h, 16.489), T.milk, 'stone', w.angle)
    }
  }
  if (c.detail) seams(new Wall(c, f.p(0), f.p(0.387)), 0.23, 4.054, 0.052, T.joint)
}
export function buildFinance(c: Craft, place: FacultyPlace) {
  const pn = financePlan(place),
    h = Math.max(20.8, place.height)
  north(c, pn, h)
  south(c, pn, h)
  lobby(c, pn)
  link(c, pn, h)
}
