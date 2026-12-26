/**
 * Humanities precinct, including the west drum of Building 5. The partition
 * below tiles the OSM polygon. All five voids stay open through the roof.
 */
import {
  T,
  Wall,
  add,
  building,
  curtain,
  entryDoors,
  facade,
  handrail,
  linearRoof,
  localRings,
  mix,
  mul,
  narrowLights,
  plus,
  rhythm,
  seams,
  service,
  span,
  stair,
  strips,
  sub,
  tone,
  utilityRoom,
} from './base.ts'
import type { Craft, FacultyPlace, P, Ring } from './base.ts'

/** These partitions are also used for the geometric audit. The returned wing
 * boundaries share survey vertices instead of independent bounding boxes.
 */
export function humanitiesPlan(place: FacultyPlace) {
  const loops = localRings(place),
    p = loops[0],
    q = loops[4]
  if (p.length !== 45 || q.length !== 15)
    throw new Error('Humanities perimeter or central courtyard was edited')
  const northwest = p.slice(21, 30).concat(q.slice(3, 6))
  const northeast = p.slice(16, 21).concat(q.slice(6, 9))
  const east = p.slice(5, 16).concat(q.slice(8, 10))
  const south = p.slice(39).concat(p.slice(0, 5), q.slice(10, 14))
  const drum = p.slice(30, 39).concat([q[14], q[0], q[1]])
  const links = [
    [p[20], p[21], q[5], q[6]],
    [p[15], p[16], q[8]],
    [p[4], p[5], q[9], q[10]],
    [p[29], p[30], q[1], q[2], q[3]],
    [p[38], p[39], q[13], q[14]],
  ]
  return { p, q, loops, northwest, northeast, east, south, drum, links }
}
type Plan = ReturnType<typeof humanitiesPlan>

/** A small setback trace follows the photographed elliptical end. */
function arcPath(control: Ring, count: number): Ring {
  const out: Ring = []
  for (let i = 0; i < control.length - 1; i++) {
    const a = control[i],
      b = control[i + 1]
    const prev = control[Math.max(0, i - 1)],
      next = control[Math.min(i + 2, control.length - 1)]
    const c1 = plus(a, sub(b, prev), 1 / 6),
      c2 = plus(b, sub(a, next), 1 / 6)
    for (let j = 0; j < count; j++) {
      const t = j / count,
        u = 1 - t
      out.push(
        add(add(mul(a, u ** 3), mul(c1, 3 * u * u * t)), add(mul(c2, 3 * u * t * t), mul(b, t ** 3))),
      )
    }
  }
  out.push(control[control.length - 1])
  return out
}

function westHall(c: Craft, scheme: Plan) {
  const { drum } = scheme
  const sill = 0.781,
    podium = 5.38,
    mid = 13.472,
    H = 21.59
  const center: P = [-39.21, 3.435]
  const outer = arcPath(drum.slice(0, 9), c.detail ? 7 : 4)
  const topRing = outer.concat(drum.slice(9))
  const lower = drum.map(p => mix(center, p, 0.671))
  // The curtain hangs over a structurally separate recessed ground floor.
  c.solid(lower, -0.093, podium - 0.379, 0x5b6e6e, 'metal', T.soffit)
  const steps = new Wall(c, [-53.783, 1.13], [-53.71, 7.15])
  const plinth: Ring = [...drum.slice(0, 3), steps.a, steps.b, ...drum.slice(5)]
  c.solid(plinth, -0.103, sill, 0xafa799, 'stone', T.panel)
  c.solid(topRing, podium - 0.428, podium, 0xc5c4b8, 'stone', 0xc7c8bd)
  c.solid(topRing, podium, H - 0.312, 0x456764, 'metal', 0xabb0a2, false)
  c.solid(topRing, H - 0.312, H, 0xbac1bb, 'metal', 0xb3b5ab, false)
  for (let i = 0; i < outer.length - 1; i++) {
    const a = outer[i],
      b = outer[i + 1],
      w = new Wall(c, a, b)
    const L = w.length
    const base = tone(0x628d88, 0.947 + 0.105 * Math.sin(i * 0.168) + ((i * 7) % 9) * 0.006)
    for (const [j, lo, hi] of [
      [0, podium, mid - 0.107],
      [1, mid + 0.131, H - 0.283],
    ]) {
      const layers = c.detail ? 4 : 2
      for (let s = 0; s < layers; s++) {
        const y = lo + ((hi - lo) * s) / layers,
          h = (hi - lo) / layers
        const tint = tone(base, 0.946 + s * 0.027 + j * 0.033)
        w.panel(0, L, y, y + h, 0.031, tint, (i * 7 + j * 13 + s) % 7 > 1 ? 'glass' : 'metal', 0.701, 1.163)
        w.panel(0, L, y, y + 0.055, 0.064, 0x425e5c, 'metal')
        if (c.detail) w.panel(0, L, y + h * 0.727, y + h * 0.727 + 0.031, 0.057, 0x4e6968, 'metal')
      }
    }
    w.trim(-0.014, L + 0.014, mid - 0.118, mid + 0.147, 0.018, 0.176, 0x9baba6)
    if (c.detail) w.trim(-0.036, 0.036, podium - 0.023, H - 0.124, 0.006, 0.207, 0x97a8a5)
    else w.panel(-0.066, 0.066, podium, H - 0.207, 0.095, 0x9baba9, 'metal')
    w.panel(0, L, podium + 0.046, podium + 0.22, 0.093, 0x637c7b, 'metal')
  }
  c.edge(lower, (a, b) => {
    if (span(a, b) < 1.35) return
    curtain(new Wall(c, a, b), sill + 0.086, podium - 0.457, 1, {
      glass: 0x506562,
      frame: 0x445352,
      bay: 1.976,
      noRibs: true,
    })
  })
  // Two central columns and four returns carry the overhanging gallery.
  for (const p of [
    [-53.408, -0.081],
    [-53.317, 8.152],
    [-47.138, -4.587],
    [-46.08, 11.886],
    [-39.733, -6.893],
    [-38.694, 13.034],
  ] as P[]) {
    c.box(...p, 0.964, 0.933, sill - 0.019, podium - 0.399, 0xc9c7ba, 'stone', -0.062)
    c.box(...p, 1.072, 0.999, sill - 0.025, sill + 0.178, 0xa3a299, 'stone', -0.062)
  }
  const front = new Wall(c, [-51.492, -0.276], [-51.376, 8.067])
  front.box(0, front.length, sill, podium - 0.371, -2.686, 0.016, 0x4a5b57, 'metal')
  entryDoors(front, front.length / 2, 6.19, sill, 2.842, 0.087, 6, T.rail)
  front.trim(0.147, front.length - 0.159, 3.732, 4.384, 0.039, 0.291, 0x5d5040)
  front.label(1.113, front.length - 1.044, 3.818, 4.304, 0.323, '冯契学术成就陈列室', 0xe1cc9d, false, true)
  front.box(-0.151, front.length + 0.151, 4.457, 4.643, 0.157, 1.513, T.trim, 'metal')
  stair(steps, 0.085, sill, 1.62, 5, 0xc8c3b8, [0.144, steps.length - 0.144])
  // The courtyard side of the drum has a flatter plane with a central stone back.
  const q = scheme.q
  for (const edge of [new Wall(c, q[1], drum[0]), new Wall(c, drum[8], q[14])]) {
    curtain(edge, podium, H - 0.32, 4, {
      glass: 0x5f8584,
      frame: 0x5b7174,
      accent: T.trim,
      bay: 1.614,
      spandrel: 0x698582,
    })
  }
  const rear = new Wall(c, q[0], q[1])
  rear.panel(0, rear.length, 0.336, H - 0.198, 0.049, T.panel, 'stone', 0.84, 1)
  rhythm(rear, H - 0.891, 4, { ground: podium, gap: 0.733, ratio: 0.528, grid: true })
  strips(new Wall(c, q[14], q[0]), H - 0.96, 4, 1)
  if (c.detail) {
    const rearSlot = new Wall(c, q[0], q[1])
    linearRoof(rearSlot, H, 4.323, 18.127, 4.961, 0.628)
  }
}

/** Ribbed, open-sided passages between independent wings. */
function connectors(c: Craft, scheme: Plan, h: number) {
  for (const [j, path] of scheme.links.entries()) {
    const n = path.length
    const front = facade(c, path, 0)
    const back = n === 4 ? facade(c, path, 2) : null
    const levels = j === 1 || j === 2 ? [4.411, 8.479, 12.602, 16.409] : [4.394, 8.441, 12.496, 16.534]
    c.solid(path, -0.057, 0.289, T.stone, 'stone', T.panel)
    for (const [k, y] of levels.entries()) {
      c.solid(path, y - 0.343, y, T.panel, 'stone', T.stone)
      if (k < 3) {
        if (j === 4 || j === 1) {
          curtain(front, y + 0.045, levels[k + 1] - 0.387, 1, {
            bay: 1.674,
            glass: 0x637b80,
            frame: T.frame,
            accent: T.trim,
          })
        } else {
          handrail(c, front.a, front.b, y, y, 0.976, 1.732, T.rail, 3)
          if (back) handrail(c, back.a, back.b, y, y, 0.978, 1.852, T.rail, 3)
        }
      } else {
        handrail(c, front.a, front.b, y, y, 0.941, 2.15, T.rail, 2)
      }
    }
    for (const u of [0.325, front.length - 0.332]) {
      const p = front.p(u, -0.489)
      c.box(...p, 0.393, 0.444, 0.287, h - 0.887, T.milk, 'stone', front.angle)
    }
  }
}

function northWing(c: Craft, scheme: Plan, h: number) {
  const { p, q, northwest, northeast, loops } = scheme
  building(c, northwest, [loops[2]], h, T.shell)
  building(c, northeast, [loops[1]], h - 0.035, T.shell)
  // The long north arc is shaded by horizontal blades. They return around
  // both ends, leaving open roof wells over the two narrow service courts.
  for (const i of [17, 18, 22, 23, 24]) {
    const w = facade(c, p, i),
      L = w.length
    curtain(w, 0.675, h - 0.989, 4, {
      bay: 3.14,
      glass: 0x778d8d,
      accent: 0xb9b9b0,
      spandrel: 0x99a29f,
      noRibs: true,
    })
    const n = c.detail ? 20 : 8
    for (let j = 0; j < n; j++) {
      const y = 1.405 + ((h - 2.26) * j) / n
      w.trim(-0.035, L + 0.035, y, y + 0.115, 0.133, 0.509, 0xc0bfb4, 'stone')
    }
    const count = Math.max(1, Math.round(L / 4.077))
    for (let j = 0; j < count; j++) {
      const u = (L * j) / count
      w.trim(u - 0.098, u + 0.105, 0.596, h + 0.309, 0.02, 0.594, T.lintel, 'stone')
    }
    w.trim(-0.083, L + 0.083, h - 0.269, h + 0.072, 0.02, 0.621, T.milk, 'stone')
  }
  const end = facade(c, p, 25)
  narrowLights(end, h - 0.633, 4, 3, true)
  for (const i of [27, 28, 16]) {
    const w = facade(c, p, i)
    if (i === 16) rhythm(w, h - 0.589, 4, { count: 4, ratio: 0.427, grid: true })
    else narrowLights(w, h - 0.6, 4, i === 28 ? 2 : 3)
  }
  // Courtyard fronts have double-height grey-green glazed screens with
  // deep metal rails and a light, continuous cantilever at the base.
  for (const i of [3, 7]) {
    const w = facade(c, q, i),
      L = w.length
    curtain(w, 0.359, 4.184, 1, { bay: 2.624, glass: 0x546565, spandrel: 0x687474 })
    curtain(w, 4.337, h - 0.913, 3, {
      bay: 1.946,
      glass: 0x789b97,
      frame: 0x718c8c,
      spandrel: 0x769388,
      accent: 0xc2c6ba,
      ledge: 0.099,
    })
    w.trim(0, L, 4.112, 4.427, 0.078, 0.527, T.milk, 'stone')
    const cant = Math.floor(L / 1.139)
    if (c.detail)
      for (let j = 0; j < cant; j++) {
        const u = ((j + 0.5) * L) / cant
        w.trim(u - 0.034, u + 0.035, 4.369, h - 0.656, 0.084, 0.202, T.trim)
      }
    if (i === 7) {
      const a = L * 0.355,
        b = L * 0.72
      w.panel(a, b, 8.764, 11.299, 0.251, 0x516666, 'metal')
      w.panel(a + 0.18, b - 0.18, 8.971, 11.111, 0.262, 0x69878b, 'glass')
      for (let j = 1; j < 4; j++) {
        const x = a + ((b - a) * j) / 4
        w.panel(x - 0.049, x + 0.052, 8.907, 11.144, 0.286, T.rail, 'metal')
      }
    }
    entryDoors(w, L * 0.5, 4.835, 0.351, 3.179, 0.185, 4, T.frame)
    const n = Math.max(3, Math.round(L / 5.711))
    for (let j = 0; j < n; j++)
      c.box(...w.p(((j + 0.5) * L) / n, 0.294), 0.333, 0.358, 0.126, 4.19, T.lintel, 'stone', w.angle)
  }
  // Rooftop circulation blocks are within the two surveyed perimeter walls.
  utilityRoom(facade(c, q, 3), h - 0.462, 22.692, 3.481, 5.952, 3.076, 1.828)
  utilityRoom(facade(c, q, 7), h - 0.497, 7.436, 5.297, 5.772, 3.189, 1.506)
  if (c.detail) service(facade(c, q, 7), h - 0.497, 15.11, 4.827, 3, 2.144)
}

function southWing(c: Craft, scheme: Plan, h: number) {
  const { p, q, loops, south } = scheme
  building(c, south, [loops[5]], h, T.shell)
  const west = facade(c, p, 40)
  narrowLights(new Wall(c, west.p(3.165), west.b), h - 0.586, 4, 3, true)
  west.trim(0.172, 0.459, 0.148, h - 0.117, 0.016, 0.187, T.mist, 'stone')
  const westGlass = new Wall(c, west.p(0.456, 0.098), west.p(2.798, 0.098))
  curtain(westGlass, 0.226, h - 0.627, 4, { count: 2, glass: 0x4f6b73, accent: T.rail, noRibs: true })
  const blind = facade(c, p, 42)
  seams(blind, 0.42, h - 0.621, 0.016, 0x9d9b94, 2.346, 1.222, 0.012)
  blind.trim(blind.length - 0.519, blind.length - 0.18, 0.131, h - 0.687, 0.009, 0.117, 0x98968d)
  // Paired punched lights at the southwest return.
  rhythm(facade(c, p, 43), h - 0.497, 4, { count: 5, gap: 0.53, ratio: 0.391, panes: 2 })
  for (const i of [44, 0, 1, 2]) {
    const w = facade(c, p, i),
      L = w.length
    const count = Math.max(2, Math.round(L / 4.65))
    curtain(w, 0.518, h - 0.799, 4, {
      count,
      glass: 0x7b9c97,
      frame: 0x728a8b,
      accent: 0xc6c7bb,
      spandrel: 0x869994,
      ledge: 0.219,
    })
    for (let j = 0; j < count; j++) {
      const x = (L * j) / count
      const l = w.p(x - 0.26, 0.012),
        r = w.p(x + 0.339, 0.072)
      const ll = w.p(x - 0.365, 0.564),
        rr = w.p(x + 0.423, 0.537)
      c.solid([l, r, rr, ll], 0.192, h + 0.176, 0xcecdc2, 'stone', T.lintel)
      if (c.detail) {
        w.trim(x - 0.084, x + 0.171, 0.49, h - 0.379, 0.56, 0.825, 0xadaea6, 'stone')
        for (let k = 1; k <= 3; k++) {
          const y = 0.524 + ((h - 1.324) * k) / 4
          w.trim(x + 0.451, x + L / count - 0.369, y - 0.202, y + 0.076, 0.137, 0.52, T.milk, 'stone')
        }
      }
    }
    w.trim(0, L, h - 0.268, h + 0.054, 0.029, 0.577, T.milk, 'stone')
  }
  const front = facade(c, q, 12),
    L = front.length
  rhythm(front, h - 0.673, 4, { count: 12, ratio: 0.53, gap: 0.493, grid: true })
  const x = L * 0.511
  entryDoors(front, x, 5.656, 0.287, 3.331, 0.313, 6, T.rail)
  front.trim(x - 3.426, x + 3.428, 3.618, 3.823, 0.107, 0.89, T.trim)
  service(front, h - 0.462, 4.794, 4.588, 4)
  linearRoof(front, h - 0.462, 14.514, 41.668, 5.256, 0.98)
}

function eastWing(c: Craft, scheme: Plan, h: number) {
  const { p, q, loops, east } = scheme
  building(c, east, [loops[3]], h, T.panel)
  for (let i = 6; i <= 13; i++) {
    const w = facade(c, p, i),
      L = w.length
    const bays = Math.max(2, Math.round(L / 3.631))
    curtain(w, 0.537, h - 0.806, 4, {
      count: bays,
      glass: 0x65847e,
      frame: 0x526864,
      accent: 0x9aafab,
      spandrel: 0x7c8f8d,
      noRibs: true,
    })
    for (let j = 0; j < bays; j++) {
      const x = (j * L) / bays
      w.trim(x - 0.158, x + 0.173, 0.364, h + 0.886, 0.026, 0.538, T.lintel, 'stone')
    }
    for (const y of [4.479, 8.423, 12.386]) {
      w.trim(-0.04, L + 0.051, y - 0.188, y + 0.074, 0.075, 0.585, T.mist, 'stone')
      if (c.detail)
        handrail(c, w.p(0, 0.54), w.p(L, 0.54), y + 0.074, y + 0.074, 0.842, 1.922, T.rail, 2, i !== 6)
    }
    // The outer gallery continues as an open frame above the parapet.
    w.box(-0.071, L + 0.062, h + 0.686, h + 0.97, 0.119, 0.571, T.milk)
  }
  const inside = facade(c, q, 8),
    L = inside.length
  curtain(inside, 0.424, 12.424, 3, { glass: 0x75918d, frame: 0x5f716f, accent: T.trim, bay: 1.867 })
  rhythm(inside, h - 0.781, 1, { count: 10, ground: 12.711, ratio: 0.511, grid: false })
  entryDoors(inside, L * 0.493, 4.719, 0.258, 3.242, 0.196, 4)
  for (const i of [3, 14]) narrowLights(facade(c, p, i), h - 0.483, 4, 2)
  utilityRoom(inside, h - 0.462, 7.837, 7.336, 5.218, 4.348, 1.674)
  linearRoof(inside, h - 0.462, 14.638, 31.217, 6.238, 0.88)
}

/** Windows on the smaller service light wells. No horizontal faces span them. */
function wells(c: Craft, scheme: Plan, h: number) {
  for (const i of [1, 2, 3, 5]) {
    const ring = scheme.loops[i]
    for (let j = 0; j < ring.length; j++) {
      const w = facade(c, ring, j)
      if (w.length < 4.05) continue
      rhythm(w, h - 0.824, 4, {
        count: Math.max(1, Math.round(w.length / 4.798)),
        gap: 0.783,
        ratio: 0.482,
        panes: 2,
        sealed: true,
      })
    }
  }
}

export function buildHumanities(c: Craft, place: FacultyPlace) {
  const p = humanitiesPlan(place)
  const h = place.height
  northWing(c, p, h)
  southWing(c, p, h)
  eastWing(c, p, h)
  wells(c, p, h)
  connectors(c, p, h)
  westHall(c, p)
}
