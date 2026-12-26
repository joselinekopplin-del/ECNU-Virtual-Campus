/**
 * Minhang library. The wrapped drum and the lower library are separate shells.
 * Measured building data: ECNU Infrastructure Office, 52 m, 12 storeys in the
 * main tower. Curvature and detailing are photo-derived, not survey geometry.
 */
import { Craft, Wall, PALETTE as C, blend, tone, v3 } from './craft.ts'
import type { V } from './craft.ts'
import {
  add,
  area,
  dir,
  libraryPlan,
  mul,
  normal,
  plus,
  rect,
  rot,
  sub,
  towerRadius,
  unit,
} from './plan.ts'
import type { P, Ring } from './plan.ts'
import { curtain, entryDoors, handrail, plantRoom, roofCoping, seams, stair, vent } from './details.ts'

const TAU = Math.PI * 2
const SCREEN = 0x405058
const EDGE = 0x28393f
const BASE = 4.38
const EAVE = 23.24
const CREST = 52
const OFFICE_DY = (EAVE - 1.08 - BASE) / 4
const WARM_STONE = 0xcfbca8
type Plan = ReturnType<typeof libraryPlan>

function wrap(i: number, n: number) {
  const a = (i / n) * TAU + 0.117
  const radius = towerRadius - 1.04 + (i / n) * 1.16
  const top = CREST - 2.28 + (i / n) * 2.28
  const outside: P = [Math.sin(a), Math.cos(a)]
  return { a, radius, top, outside, p: (r = 0) => mul(outside, radius + r) }
}

/** Ellipses are ornamental steel traces on the glass, not clock faces. */
function ellipse(c: Craft, theta: number, height: number, rx: number, ry: number, tilt: number) {
  const n = c.detail ? 48 : 24
  let prev: V | undefined
  for (let i = 0; i <= n; i++) {
    const phi = (i * TAU) / n
    const [dx, dy] = rot([rx * Math.cos(phi), ry * Math.sin(phi)], tilt)
    let t = theta + dx / towerRadius
    if (t < 0.117) t += TAU
    const r = towerRadius - 1.04 + ((t - 0.117) / TAU) * 1.16 + 0.32
    const p: V = [r * Math.sin(t), height + dy, r * Math.cos(t)]
    if (prev) c.beam(prev, p, 0.115, 0.112, EDGE)
    prev = p
  }
}

function drum(c: Craft) {
  const n = c.detail ? 96 : 48
  const foot: Ring = [],
    battenCount = c.detail ? 1 : 2
  const baseY = 0.32,
    deck = 46.8,
    dy = (deck - baseY) / 12
  const wallBase = 0x5f737f,
    wallHigh = 0x879da5
  // The outer wall is a one-turn scroll, with a different radius and screen
  // height on each side of the vertical seam visible from the main lawn.
  for (let i = 0; i < n; ++i) {
    const A = wrap(i, n),
      B = wrap(i + 1, n)
    const a = A.p(),
      b = B.p()
    const lightWell = A.a > 4.18 && A.a < 5.18
    const t = (Math.cos((A.a - 0.98) * 3) + 1) * 0.5
    const tint = blend(wallBase, wallHigh, 0.16 + t * 0.37)
    foot.push(a)
    c.panel(a, b, -0.18, baseY, C.strip, 'metal')
    const w = new Wall(c, a, b)
    const len = w.length
    for (let floor = 0; floor < 12; ++floor) {
      const y = baseY + dy * floor
      const fade = floor / 12
      const tintY = blend(tint, 0x99b1ba, fade * 0.43)
      const k = (i * 7 + floor * 19) % 17
      const reflective = lightWell && floor > 3 && floor < 11
      const col = reflective ? tone(tintY, 1.13) : tone(tintY, 0.946 + (k % 6) * 0.017)
      if (c.detail) {
        // Deep steel belt, sill, operable strip and upper light.
        w.panel(0, len, y, y + dy * 0.24, 0, reflective ? col : tone(tintY, 0.83), 'metal', 0.85, 1)
        w.panel(0, len, y + dy * 0.24, y + dy, 0, col, k < 11 || reflective ? 'glass' : 'metal', 0.8, 1.09)
        for (let m = 1; m <= 4; ++m) {
          const band = y + dy * m * 0.25
          const s = m === 4 ? 0.087 : 0.044
          w.panel(-0.008, len + 0.008, band - s, band, 0.033, m === 4 ? EDGE : SCREEN, 'metal')
        }
        if (k === 0 && !reflective) {
          w.panel(0.066, len - 0.064, y + dy * 0.29, y + dy * 0.485, 0.035, tone(col, 0.8), 'metal')
        }
      } else {
        w.panel(0, len, y, y + dy, 0, col, 'glass', 0.67, 1.07)
        w.panel(-0.01, len + 0.01, y + dy - 0.14, y + dy, 0.048, EDGE, 'metal')
        for (const f of [0.33, 0.66])
          w.panel(0, len, y + dy * f - 0.061, y + dy * f, 0.045, SCREEN, 'metal')
      }
    }
    const rimY = deck + 0.74
    c.panel(a, b, deck, rimY, SCREEN, 'metal')
    // Real open crown. Gaps between the parapet rails show the sky from below.
    const bands = c.detail ? 4 : 2
    for (let k = 1; k <= bands; ++k) {
      const ay = rimY + ((A.top - rimY) * k) / bands
      const by = rimY + ((B.top - rimY) * k) / bands
      if (c.detail && (k === bands || k % 2 === 0))
        c.beam(v3(a, ay - 0.08), v3(b, by - 0.08), 0.13, 0.14, SCREEN)
      else c.face([v3(a, ay - 0.1), v3(b, by - 0.1), v3(b, by), v3(a, ay)], SCREEN, 'metal')
      if (k < bands - 1 && c.detail) {
        const y0 = rimY + ((A.top - rimY) * (k - 1)) / bands
        const y1 = rimY + ((B.top - rimY) * (k - 1)) / bands
        c.face(
          [v3(A.p(-0.029), y0), v3(B.p(-0.029), y1), v3(B.p(-0.029), by), v3(A.p(-0.029), ay)],
          0x81949c,
          'metal',
        )
      }
    }
    if (c.detail && i % 4 === 0) {
      c.box(...a, 0.105, 0.245, 0.05, A.top - 0.015, EDGE, 'metal', -A.a, false)
    } else {
      const r = i % battenCount === 0 ? 0.049 : 0.029
      w.panel(-r, r, baseY, A.top, 0.068, SCREEN, 'metal')
    }
    if (c.detail) {
      const f = dy * 6 + baseY
      c.panel(A.p(0.091), B.p(0.091), f - 0.19, f - 0.083, 0x607279, 'metal')
    }
  }
  const end = wrap(n, n)
  foot.push(end.p())
  c.panel(end.p(), foot[0], -0.12, CREST, EDGE, 'metal')
  c.panel(foot[0], end.p(), 46.6, CREST, SCREEN, 'metal')
  c.cap(foot, deck + 0.61, 0x888d8c, 'metal')
  c.cylinder([0, 0], 12.6, deck + 0.59, deck + 0.91, C.silver, 'metal', c.detail ? 48 : 28)
  c.cylinder([-0.35, -1.2], 7.6, deck + 0.9, deck + 2.55, 0xb17359, 'stone', c.detail ? 44 : 24)
  c.cylinder([-0.35, -1.2], 7.8, deck + 2.55, deck + 2.69, 0xb6765e, 'metal', c.detail ? 44 : 24)
  if (c.detail) {
    for (let i = 0; i < 12; ++i) {
      const u = dir((i * TAU) / 12)
      c.line(mul(u, 8.95), mul(u, 12.6), deck + 0.92, deck + 0.98, 0.115, C.rail)
    }
    vent(c, [9.6, 2.4], deck + 0.92, 1.9, 3.0, 1.06, 0.15)
    vent(c, [-9.2, 2.4], deck + 0.92, 1.9, 3.0, 1.06, -0.15)
    c.box(1.17, 9.78, 5.8, 2.1, deck + 0.91, deck + 1.6, 0xc2b6a8, 'stone', -0.15)
  }
  ellipse(c, -0.69, 23.5, 4.0, 3.38, 0.82)
  ellipse(c, 0.77, 30.6, 5.7, 3.17, -0.28)
  ellipse(c, -2.03, 32.1, 5.8, 3.95, 0.2)
  // Small east entry near the tower base.
  const glassDoor = new Wall(c, [15.86, 8.25], [17.55, 2.2])
  entryDoors(glassDoor, glassDoor.length / 2, glassDoor.length - 0.3, 0.15, 3.2, 0.09)
  c.box(16.93, 5.07, 7.4, 3.1, 3.51, 3.69, C.copper, 'metal', -1.274)
}

function growingOffset(points: Ring, d: number): Ring {
  const sign = area(points) > 0 ? -1 : 1
  return points.map((p, i) => {
    const a = points[(i + points.length - 1) % points.length],
      b = points[(i + 1) % points.length]
    const na = normal(unit(sub(p, a))),
      nb = normal(unit(sub(b, p)))
    const avg = unit(add(na, nb))
    const cos = Math.max(0.55, avg[0] * na[0] + avg[1] * na[1])
    return plus(p, avg, (sign * d) / cos)
  })
}

function limestoneEnd(w: Wall, left: boolean) {
  const L = w.length,
    c = w.c
  w.panel(0, L, -0.06, EAVE, 0.04, WARM_STONE, 'stone', 0.82, 1.04)
  if (c.detail) seams(w, 0.18, EAVE - 0.08, 0.058, 0xb5a493, 1.82, 0.92)
  const sliver = (a: number, b: number, y0: number, y1: number) => {
    w.panel(a - 0.046, b + 0.046, y0 - 0.046, y1 + 0.046, 0.072, C.dark, 'metal')
    w.panel(a, b, y0, y1, 0.084, C.tint, 'glass', 0.63, 1.11)
    if (c.detail) {
      w.trim(a - 0.065, b + 0.065, y0 - 0.097, y0 - 0.026, 0.061, 0.176, 0xbaa692, 'stone')
      if (b - a > y1 - y0) {
        for (let i = a + 1.1; i < b; i += 1.1) w.panel(i, i + 0.032, y0, y1, 0.105, SCREEN, 'metal')
      } else {
        for (let y = y0 + 1.27; y < y1; y += 1.27) w.panel(a, b, y, y + 0.035, 0.106, SCREEN, 'metal')
      }
    }
  }
  sliver(left ? L * 0.82 : L * 0.18, left ? L * 0.85 : L * 0.21, 4.2, 21.04)
  if (left) {
    sliver(L * 0.87, L * 0.9, 6.82, 19.6)
    for (let i = 0; i < 5; ++i) sliver(L * 0.15, L * 0.74, 6.2 + 3.28 * i, 6.81 + 3.28 * i)
  } else {
    sliver(L * 0.305, L * 0.66, 20.14, 20.57)
    sliver(L * 0.316, L * 0.39, 16.07, 16.47)
    sliver(L * 0.5, L * 0.65, 16.07, 16.47)
    for (const y of [7.62, 12.04]) sliver(L * 0.32, L * 0.475, y, y + 0.39)
    sliver(L * 0.61, L * 0.66, 7.45, 13.77)
    sliver(L * 0.46, L * 0.8, 4.01, 5.03)
    const glyphs = ['图', '书', '馆']
    glyphs.forEach((glyph, i) =>
      w.label(L * 0.827, L * 0.913, 19.52 - 4.32 * i, 21.28 - 4.32 * i, 0.131, glyph, 0xaa9984, true),
    )
  }
}

function backAndFlanks(c: Craft, p: Plan) {
  const s = p.skirt
  const face = (a: P, b: P) => new Wall(c, a, b)
  const glass = (a: P, b: P, z = 0.026) => {
    const w = face(a, b)
    curtain(w, 0.06, EAVE - 0.87, 5, {
      z,
      bay: 3.46,
      glass: 0x718590,
      frame: 0x485760,
      accent: 0x9da8ac,
      ledge: 0.083,
    })
    w.panel(0, w.length, -0.1, 0.28, z + 0.061, WARM_STONE)
    w.panel(0, w.length, EAVE - 0.87, EAVE, z + 0.012, C.strip, 'metal')
    if (c.detail)
      for (let j = 0; j < 6; j++) {
        const y = EAVE - 0.81 + j * 0.126
        w.panel(0, w.length, y, y + 0.04, z + 0.11, C.silver, 'metal')
      }
  }
  glass(s[5], s[4])
  glass(s[7], s[6])
  const back = face(s[6], s[5])
  const L = back.length
  glass(s[6], back.p(L * 0.18))
  glass(back.p(L * 0.53), s[5])
  const core = new Wall(c, back.p(L * 0.18, 0.21), back.p(L * 0.45, 0.21))
  limestoneEnd(core, true)
  back.panel(L * 0.45, L * 0.53, 0.02, EAVE, 0.033, 0x414c51, 'metal')
  for (let i = 1; i <= 5; ++i) {
    const y = i * 4.373
    back.trim(L * 0.45 - 0.01, L * 0.53, y - 0.27, y, 0.02, 0.31, C.silver)
  }
  // The longer end has a much deeper stone bay and an external screen.
  const east = face(s[8], s[7])
  const t0 = east.p(14.1),
    t1 = east.p(31.4)
  glass(s[8], t0)
  limestoneEnd(face(t0, t1), true)
  glass(t1, s[7])
  if (c.detail) {
    for (let i = 0; i < 30; ++i) {
      const u = 33 + i * 1.46
      east.trim(u - 0.07, u + 0.07, 2, 21, 0.13, 0.55, 0xb6b2a7)
    }
  }
  const sw = face(s[9], s[8])
  const edge = sw.p(sw.length * 0.267)
  glass(s[9], edge)
  limestoneEnd(face(edge, s[8]), false)
}

function courtyardFacade(c: Craft, p: Plan) {
  const { curved } = p
  for (let i = 0; i < curved.length - 1; i++) {
    const a = curved[i + 1],
      b = curved[i],
      w = new Wall(c, a, b)
    if (i >= curved.length - 6) {
      if (i === curved.length - 6) limestoneEnd(new Wall(c, curved.at(-1)!, b), true)
      continue
    }
    curtain(w, BASE, EAVE - 1.08, 4, {
      count: 1,
      frame: 0x44545f,
      accent: 0xa1acb0,
      glass: 0x6c828c,
      spandrel: 0x596f79,
      z: 0.048,
    })
    w.panel(0, w.length, -0.1, BASE, 0.048, C.concrete, 'stone')
    w.panel(0, w.length, EAVE - 1.08, EAVE, 0.053, 0x414e53, 'metal')
    if (c.detail) {
      for (let j = 0; j < 7; ++j) {
        const y = EAVE - 1.035 + j * 0.133
        w.panel(0, w.length, y, y + 0.045, 0.095, C.silver, 'metal')
      }
      w.trim(-0.085, 0.085, BASE, EAVE, 0.086, 0.39, C.silver)
      for (let k = 0; k < 4; k++) {
        const y = BASE + k * OFFICE_DY
        w.panel(0, w.length, y + 1.07, y + 1.12, 0.113, C.silver, 'metal')
        for (let l = 0; l < 3; l++) {
          const u = (w.length * (l + 0.5)) / 3
          const width = w.length / 6
          w.panel(u - width + 0.06, u + width - 0.06, y + 1.135, y + 2.18, 0.114, 0x394b53, 'metal')
          w.panel(
            u - width + 0.105,
            u + width - 0.105,
            y + 1.18,
            y + 2.13,
            0.125,
            0x819199,
            (k + l + i) % 5 ? 'glass' : 'metal',
            0.71,
            1.12,
          )
        }
      }
    }
  }
}

function roof(c: Craft, p: Plan) {
  const outline = growingOffset(p.envelope, 1.82)
  c.solid(outline, EAVE, EAVE + 0.54, 0xb2bdc1, 'metal', 0x85898a)
  const lip = growingOffset(p.envelope, 2.03)
  c.solid(lip, EAVE + 0.54, EAVE + 0.66, C.silver, 'metal', 0x777b79)
  const top = EAVE + 0.66
  if (c.detail) roofCoping(c, outline, top, 0.16, 0.18, C.pale, C.silver)
  // Flat roof with two low glazed lights. Their positions follow the reading
  // floor diagram, their pitch and frame spacing are inferred.
  const rooflight = (x: number, z: number, width: number, depth: number) => {
    const r = rect(x - width / 2, z - depth / 2, x + width / 2, z + depth / 2)
    c.solid(r, top, top + 0.28, C.silver, 'metal', 0x78888e)
    if (c.detail) {
      const high = top + 0.3
      const n = Math.round(width / 1.83),
        m = Math.round(depth / 2.06)
      for (let i = 0; i <= n; i++) {
        const u = x - width / 2 + (width * i) / n
        c.line([u, z - depth / 2], [u, z + depth / 2], high, high + 0.061, 0.105, C.pale, 'metal', true)
      }
      for (let j = 0; j <= m; j++) {
        const v = z - depth / 2 + (depth * j) / m
        c.line(
          [x - width / 2, v],
          [x + width / 2, v],
          high + 0.01,
          high + 0.071,
          0.105,
          C.pale,
          'metal',
          true,
        )
      }
    }
  }
  rooflight(28.6, -72.8, 17, 12.7)
  rooflight(82.4, -39.8, 12, 16.4)
  plantRoom(c, [64.6, -72.7], 12.1, 6.34, top, 1.89, 0.055, 0xafa99c)
  plantRoom(c, [10.9, -72.9], 5.55, 8.62, top, 1.66, 0.035)
  if (c.detail) {
    for (let i = 0; i < 7; ++i) vent(c, [40.4 + i * 2.39, -80.1], top, 1.84, 2.95, 1.08, 0.04)
    for (let i = 0; i < 5; ++i) vent(c, [88.5, -75.6 + i * 2.85], top, 2.24, 1.9, 1.23, 0.025)
    c.box(53.5, -75.3, 14.9, 0.82, top + 0.02, top + 0.44, C.silver, 'metal')
    c.box(45.8, -76.9, 0.88, 3.22, top + 0.01, top + 0.46, C.silver, 'metal')
  }
}

function entrance(c: Craft, p: Plan) {
  const { podium, entrance: foyer } = p
  c.solid(podium, -0.12, BASE, 0xc8b59f, 'stone', C.concrete)
  const steps = new Wall(c, [27.2, -2.3], [58.1, -2.3])
  stair(steps, 0.09, BASE, 11.8, 26, 0xa9aaa5, [0.25, 7.8, 23.1, 30.65], 1.44)
  if (c.detail) {
    for (const u of [0, 7.72, 23.18, 30.9]) {
      const x = steps.p(u)[0]
      for (const [z, h] of [
        [-2.3, BASE],
        [2.88, 2.24],
        [4.32, 2.24],
        [9.43, 0.12],
      ]) {
        c.box(x, z, 0.32, 0.29, h - 0.18, h + 0.87, C.strip, 'metal')
        c.box(x, z, 0.35, 0.32, h + 0.87, h + 0.93, C.silver, 'metal')
      }
    }
    const front = new Wall(c, [58.1, -2.29], [71.6, -2.29])
    for (let i = 0; i < 4; ++i) {
      const u = 1.27 + 3.28 * i
      front.panel(u - 0.66, u + 0.66, 0.53, 3.11, 0.05, C.tint, 'glass')
      front.trim(u - 0.044, u + 0.044, 0.55, 3.09, 0.05, 0.12, C.silver)
    }
    seams(front, 0.18, BASE - 0.01, 0.038, 0xb7a18d)
    handrail(c, [17, -2.36], [27.2, -2.36], BASE, BASE)
    handrail(c, [58.1, -2.36], [71.52, -2.36], BASE, BASE)
    handrail(c, [71.52, -2.36], [74.31, -9.18], BASE, BASE, 1, 2.2, C.rail, 3, true)
    const side = new Wall(c, [2.9, -58.4], [5, -2.3])
    for (let i = 0; i < 4; i++) {
      const u = 13 + i * 5.2
      side.panel(u - 1, u + 1, 0.44, 3.4, 0.05, C.tint, 'glass')
    }
    handrail(c, [3.37, -44.3], [4.36, -17.5], BASE, BASE)
  }
  if (!c.detail) {
    const face = new Wall(c, [58.1, -2.29], [71.6, -2.29])
    for (let i = 0; i < 4; i++)
      face.panel(0.61 + 3.28 * i, 1.93 + 3.28 * i, 0.53, 3.11, 0.05, C.tint, 'glass')
    for (let i = 0; i < 15; i++) {
      const z = 9.5 - (11.8 * i) / 15
      const h = 0.15 + ((BASE - 0.135) * i) / 15
      c.panel([27.2, z], [58.1, z], h, h + 0.05, 0x888a87)
    }
  }
  const step2 = new Wall(c, foyer[3], foyer[2])
  stair(step2, BASE, BASE + 0.9, 2.22, 6, 0xc2bfb6, [], 0, false)
  c.solid(foyer, BASE, 13.81, 0x5a6d74, 'metal', 0x7b8585)
  c.edge(foyer, (a, b, i) => {
    if (i === 0) return
    const w = new Wall(c, a, b)
    curtain(w, BASE + 0.02, 13.76, 2, {
      glass: 0x577683,
      frame: 0x32434b,
      bay: 3.13,
      spandrel: 0x5a7380,
      noRibs: true,
      z: 0.057,
    })
    w.trim(0, w.length, 13.68, 13.86, 0.01, 0.17, C.strip)
    if (i === 2) {
      entryDoors(w, w.length * 0.49, 12.8, BASE + 0.9, 3.25, 0.105, 8, C.rail)
      w.label(w.length * 0.34, w.length * 0.64, 9.26, 10.46, 0.157, '图书馆', 0xd5b586, true, true)
    }
  })
  // Enclosed diagonal gallery between the drum and the upper lobby, visible
  // from the plaza to the west. The upper surface stays below the foyer roof.
  const g0: P = [8.5, -11.6],
    g1: P = [23.8, -32.1]
  const gallery = new Wall(c, g0, g1)
  const u = gallery.length
  gallery.box(0, u, BASE, 10.03, -3.2, 3.2, 0x536a73, 'metal')
  const east = new Wall(c, gallery.p(0, 3.2), gallery.p(u, 3.2))
  const west = new Wall(c, gallery.p(u, -3.2), gallery.p(0, -3.2))
  for (const side of [east, west]) {
    curtain(side, BASE + 0.09, 10.02, 1, { glass: 0x718b93, frame: 0x394b54, bay: 2.15, noRibs: true })
  }
  gallery.box(0, u, 10.03, 10.21, -3.44, 3.44, C.silver, 'metal')
  gallery.box(0, u, 10.21, 10.34, -2.34, 2.34, 0x6e858c, 'metal')
  if (c.detail) {
    for (let i = 1; i < 12; ++i) {
      gallery.box((i * u) / 12 - 0.055, (i * u) / 12 + 0.055, 10.34, 10.42, -2.36, 2.36, C.pale, 'metal')
    }
    // A raised skylight reinforces the diagonal visible in plan.
    const light = new Wall(c, [20.3, -26.8], [44.6, -55.3])
    light.box(0, light.length, 13.81, 13.96, -1.44, 1.44, 0x778d91, 'metal')
    for (let i = 0; i <= 20; ++i) {
      const a = (light.length * i) / 20
      light.box(a - 0.042, a + 0.042, 13.96, 14.03, -1.49, 1.49, C.silver, 'metal')
    }
  }
  // Rust-red canopy extends over the approach between tower and main entry.
  const awning = new Wall(c, [6.1, -12], [53.9, -18.4])
  const L = awning.length,
    roofY = 8.79,
    start = -3.8,
    stop = 2.93
  awning.box(0, L, roofY, roofY + 0.13, start, stop, 0x798786, 'metal')
  for (const depth of [stop, start, 0]) {
    c.line(awning.p(0, depth), awning.p(L, depth), roofY - 0.21, roofY + 0.06, 0.2, C.copper)
  }
  const step = L / 8
  for (let i = 0; i <= 8; i++) {
    const u = step * i
    if (i < 6 || i === 8) {
      c.cylinder(
        awning.p(u, stop - 0.29),
        0.117,
        BASE - 0.05,
        roofY - 0.07,
        C.copper,
        'metal',
        c.detail ? 10 : 5,
        false,
      )
    }
    if (c.detail) {
      c.line(awning.p(u, start), awning.p(u, stop), roofY - 0.22, roofY + 0.095, 0.15, C.copper)
      if (i < 8) {
        for (const du of [step / 3, (step * 2) / 3]) {
          c.line(awning.p(u + du, start), awning.p(u + du, stop), roofY - 0.096, roofY + 0.1, 0.1, 0xaf7359)
        }
      }
    }
  }
  // Low terracotta feature screen to the right of the entrance.
  c.box(55.2, -22.04, 8.49, 0.55, BASE, 9.76, 0xb76545, 'stone', 0.008)
  const screen = new Wall(c, [50.96, -21.79], [59.44, -21.72])
  seams(screen, BASE, 9.72, 0.045, 0x87492e, 2.09, 1.04, 0.034)
  c.box(55.16, -21.14, 9.34, 1.36, BASE, BASE + 0.55, 0xbba590)
}

export function buildLibrary(c: Craft) {
  const plan = libraryPlan(c.ctx)
  c.solid(plan.envelope, -0.14, EAVE, 0xa5a298, 'stone', 0x80827e)
  backAndFlanks(c, plan)
  courtyardFacade(c, plan)
  roof(c, plan)
  entrance(c, plan)
  drum(c)
}
