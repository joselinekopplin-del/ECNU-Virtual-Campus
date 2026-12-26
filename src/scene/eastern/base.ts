/**
 * Eastern faculty buildings in Minhang. Campus geometry has already been
 * projected into metres. Keep +X east, +Z south and never rotate the OSM data.
 */
import type { LandmarkContext, P, Ring } from '../landmarks/plan.ts'
import {
  add,
  angleOf,
  area,
  circle,
  dir,
  mix,
  mul,
  normal,
  plus,
  span,
  sub,
  unit,
} from '../landmarks/plan.ts'
import { Craft, Wall, tone, v3 } from '../landmarks/craft.ts'
import type { V } from '../landmarks/craft.ts'
import {
  curtain,
  entryDoors,
  handrail,
  plantRoom,
  roofCoping,
  seams,
  stair,
  vent,
} from '../landmarks/details.ts'
export {
  Craft,
  Wall,
  add,
  angleOf,
  area,
  circle,
  dir,
  mix,
  mul,
  normal,
  plus,
  span,
  sub,
  unit,
  tone,
  v3,
  curtain,
  entryDoors,
  handrail,
  plantRoom,
  roofCoping,
  seams,
  stair,
  vent,
}
export type { P, Ring, V }

export type FacultyPlace = {
  id: string
  center: number[]
  height: number
  name: string
  rings: number[][][][]
}
export const T = {
  milk: 0xe2e2dc,
  mist: 0xcfd4d2,
  panel: 0xc3c5be,
  trim: 0xbcc3c2,
  lintel: 0xd7d8d0,
  grey: 0xafb0a8,
  shell: 0xb2ab9d,
  joint: 0x94938d,
  base: 0xa5a39a,
  stone: 0xb5b3a9,
  white: 0xe1e3de,
  rail: 0x74848a,
  frame: 0x4d5e64,
  deep: 0x30454b,
  glass: 0x65828e,
  shade: 0x526c74,
  sea: 0x59847f,
  soffit: 0x95948c,
  cap: 0xb2b8b6,
  roof: 0xaaa9a1,
  door: 0x38545b,
  bronze: 0x976e48,
  gold: 0xcdad6a,
  copper: 0xa7684e,
}
export const UP: V = [0, 1, 0]

/** Rotate only the starting index of a closed OSM ring. The survey vertices
 * and their order survive polygon normalization and winding changes.
 */
function origin(raw: number[][], center: number[], marker: P, hole = false): Ring {
  const p: Ring = raw.map(([x, z]) => [x - center[0], z - center[1]])
  if (span(p[0], p[p.length - 1]) < 0.001) p.pop()
  if (area(p) > 0 !== hole) p.reverse()
  let best = 0
  for (let i = 1; i < p.length; i++) if (span(marker, p[i]) < span(marker, p[best])) best = i
  return [...p.slice(best), ...p.slice(0, best)]
}

export function context(place: FacultyPlace, lod: 0 | 1): LandmarkContext {
  return { center: place.center, angle: 0, height: place.height, rings: place.rings[0], lod }
}
export function localRings(place: FacultyPlace): Ring[] {
  const markers: Record<string, P[]> = {
    r3900454: [
      [-13.31, 47.82],
      [20.5, -30.99],
      [-23.28, -28.39],
      [47.92, 4.97],
      [-25.64, 11.63],
      [-7.7, 38.59],
    ],
    r7102102: [
      [33.43, -25.74],
      [37.48, 2],
    ],
    w288190696: [[16.91, -3.09]],
  }
  const anchors = markers[place.id],
    all = place.rings[0]
  if (!anchors || all.length !== anchors.length)
    throw new Error('Review eastern faculty footprint: ' + place.id)
  return anchors.map((p, i) => {
    if (i === 0) return origin(all[0], place.center, p)
    const candidate = all.slice(1).map(r => origin(r, place.center, p, true))
    return candidate.reduce((a, b) => (span(a[0], p) < span(b[0], p) ? a : b))
  })
}

export function facade(c: Craft, r: Ring, i: number, margin = 0) {
  const a = r[i],
    b = r[(i + 1) % r.length],
    v = unit(sub(b, a))
  return new Wall(c, plus(a, v, margin), plus(b, v, -margin))
}

/** A rebuilt volume with its actual light wells cut out by Earcut. */
export function building(
  c: Craft,
  plan: Ring,
  holes: Ring[],
  h: number,
  colour: number,
  from = -0.1,
  coping = true,
  underside = false,
) {
  const y = coping ? h - 0.462 : h
  c.solid(plan, from, y, colour, 'stone', T.roof, underside, holes)
  if (coping) {
    roofCoping(c, plan, y, 0.384, 0.196, T.cap, colour)
    for (const hole of holes) roofCoping(c, hole, y, 0.37, 0.149, T.cap, colour, true)
  }
}

/** Fixed steel sashes with a secondary hopper and a recessed jamb. */
export function sash(
  w: Wall,
  a: number,
  b: number,
  y: number,
  h: number,
  z: number,
  col: number,
  n = 2,
  seed = 0,
  lights = true,
) {
  const c = w.c
  if (b - a < 0.19 || h < 0.12) return
  w.panel(a - 0.049, b + 0.049, y - 0.059, y + h + 0.057, z, T.deep, 'metal')
  const dx = (b - a) / n
  if (c.detail) {
    for (let j = 0; j < n; j++) {
      const x = a + j * dx,
        k = (seed * 31 + j * 19) % 23
      const shade = tone(col, 0.915 + 0.012 * k)
      w.panel(
        x + 0.023,
        x + dx - 0.024,
        y,
        y + h,
        z + 0.017,
        shade,
        lights && k % 4 !== 0 ? 'glass' : 'metal',
        0.697,
        1.132,
      )
      if (h > 0.92) {
        const bar = y + h * 0.733
        w.panel(x - 0.014, x + dx + 0.013, bar - 0.031, bar + 0.023, z + 0.047, T.frame, 'metal')
        if (k === 5 || k === 8)
          w.panel(
            x + 0.058,
            x + dx - 0.063,
            bar + 0.063,
            y + h - 0.021,
            z + 0.032,
            tone(col, 1.207),
            'metal',
          )
        if (k === 12) {
          const q = (u: number, v: number, h1: number) => v3(w.p(u, v), h1)
          w.c.face(
            [
              q(x + 0.053, z + 0.231, bar + 0.037),
              q(x + dx - 0.052, z + 0.231, bar + 0.037),
              q(x + dx - 0.052, z + 0.037, y + h - 0.009),
              q(x + 0.053, z + 0.037, y + h - 0.009),
            ],
            0x839ca4,
            'metal',
            v3(w.n, 0),
          )
          w.panel(x + 0.046, x + dx - 0.051, bar + 0.003, bar + 0.056, z + 0.236, T.mist, 'metal')
        }
      }
    }
    w.trim(a - 0.077, b + 0.077, y - 0.127, y - 0.057, z - 0.016, z + 0.141, T.trim, 'metal')
  } else {
    w.panel(
      a,
      b,
      y,
      y + h,
      z + 0.025,
      tone(col, 0.898 + (seed % 6) * 0.034),
      lights ? 'glass' : 'metal',
      0.73,
      1.12,
    )
    if (n > 2) w.panel((a + b) * 0.5 - 0.036, (a + b) * 0.5 + 0.036, y, y + h, z + 0.058, T.frame, 'metal')
  }
}

interface WindowOptions {
  count?: number
  ground?: number
  gap?: number
  ratio?: number
  grid?: boolean
  pale?: boolean
  recess?: number
  panes?: number
  floorOffset?: number
  shade?: boolean
  cornice?: boolean
  sealed?: boolean
}

export function rhythm(w: Wall, top: number, floors: number, opt: WindowOptions = {}) {
  const c = w.c,
    L = w.length,
    y0 = opt.ground ?? 0.544
  if (L < 1.623 || top <= y0 || floors <= 0) return
  const n = opt.count ?? Math.max(1, Math.round(L / (opt.grid ? 4.162 : 3.892)))
  const pitch = (top - y0) / floors,
    dx = L / n
  const col = opt.pale ? 0x849297 : 0x667e86,
    offset = opt.recess ?? 0.047
  for (let i = 0; i < floors; i++) {
    const y = y0 + i * pitch
    const height = pitch * (opt.ratio ?? 0.505),
      sill = y + pitch * (opt.floorOffset ?? 0.235)
    for (let j = 0; j < n; j++) {
      const edge = opt.gap ?? (opt.grid ? 0.362 : 0.616)
      const a = j * dx + Math.min(edge, dx * 0.33),
        b = (j + 1) * dx - Math.min(edge, dx * 0.33)
      const k = i * 11 + j * 17
      sash(
        w,
        a,
        b,
        sill,
        height,
        offset,
        col,
        opt.panes ?? Math.max(1, Math.round((b - a) / 1.041)),
        k,
        !opt.sealed,
      )
    }
    if (opt.grid) {
      w.trim(0, L, y - 0.036, y + pitch * 0.189, offset - 0.034, offset + 0.178, T.lintel, 'stone')
    } else if (opt.cornice || opt.shade) {
      w.trim(
        0,
        L,
        sill + height + 0.121,
        sill + height + 0.253,
        0.021,
        offset + (opt.shade ? 0.563 : 0.19),
        opt.pale ? T.milk : T.panel,
        'stone',
      )
    }
  }
  if (opt.grid)
    for (let i = 0; i <= n; i++) {
      const x = i * dx
      w.trim(
        Math.max(-0.027, x - 0.14),
        Math.min(L + 0.027, x + 0.14),
        y0,
        top + 0.017,
        0.012,
        offset + 0.178,
        T.milk,
        'stone',
      )
    }
  if (c.detail && L > 2.2) seams(w, 0.513, top, 0.011, 0xafaca0, 1.442, 0.947, 0.011)
}

export function narrowLights(w: Wall, top: number, levels: number, n: number, paired = false) {
  const pitch = (top - 0.513) / levels,
    L = w.length
  const gap = L / (n + 1)
  for (let j = 0; j < levels; j++) {
    const y = 0.517 + j * pitch
    for (let i = 0; i < n; i++) {
      const x = gap * (i + 1)
      for (const shift of paired ? [-0.393, 0.393] : [0]) {
        sash(
          w,
          x + shift - 0.284,
          x + shift + 0.284,
          y + pitch * 0.197,
          pitch * 0.525,
          0.044,
          T.shade,
          1,
          i + j * 31,
        )
      }
    }
  }
}

export function strips(w: Wall, top: number, levels: number, n: number) {
  if (w.length < 1) return
  const pitch = (top - 0.532) / levels,
    dx = w.length / n
  for (let i = 0; i < levels; i++) {
    const y = 0.571 + pitch * i
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5),
        hw = dx * 0.319
      sash(
        w,
        x - hw,
        x + hw,
        y + pitch * 0.483,
        Math.min(0.711, pitch * 0.224),
        0.048,
        0x708589,
        Math.max(1, Math.floor((2 * hw) / 1.108)),
        i + j,
      )
    }
  }
}

export function banner(
  w: Wall,
  y: number,
  h: number,
  x: number,
  text: string,
  width: number,
  z = 0.076,
  col = T.gold,
) {
  const chars = Array.from(text)
  for (let i = 0; i < chars.length; i++) {
    const top = y + h - (i * h) / chars.length
    w.label(x - width / 2, x + width / 2, top - (h / chars.length) * 0.914, top, z, chars[i], col, true)
  }
}

/** Flat porch with visible steel brackets and translucent-looking blue-green soffit. */
export function canopy(w: Wall, a: number, b: number, y: number, depth: number, from = 0.031) {
  const c = w.c
  w.box(a, b, y, y + 0.118, from, depth, 0x788989, 'metal')
  w.box(a - 0.041, b + 0.041, y - 0.118, y + 0.174, depth - 0.064, depth + 0.05, T.rail, 'metal')
  const n = Math.max(2, Math.round((b - a) / 1.618))
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n
    w.box(x - 0.058, x + 0.058, y - 0.147, y + 0.163, from, depth + 0.039, T.frame, 'metal')
    if (i % 2 === 0)
      c.beam(
        v3(w.p(x, from + 0.039), y + 0.613),
        v3(w.p(x, depth - 0.184), y + 0.139),
        0.038,
        0.055,
        T.rail,
      )
  }
  if (c.detail) {
    for (let j = 1; j <= 2; j++) {
      const v = from + ((depth - from) * j) / 3
      w.box(a, b, y - 0.056, y + 0.173, v - 0.042, v + 0.042, T.rail, 'metal')
    }
    for (let i = 0; i < 3; i++)
      c.cylinder(
        w.p(a + ((i + 0.5) * (b - a)) / 3, (from + depth) * 0.5),
        0.114,
        y - 0.061,
        y - 0.006,
        0xe7d6ab,
        'lamp',
        9,
      )
  }
}

/** Local flat service strips are kept away from the open courtyards. */
export function service(w: Wall, y: number, x: number, d: number, count: number, step = 2.418) {
  const c = w.c
  w.box(x - 1.117, x + step * (count - 1) + 1.117, y - 0.008, y + 0.113, -d - 1.018, -d + 1.018, 0xaaa9a1)
  for (let j = 0; j < count; j++) {
    const p = w.p(x + j * step, -d)
    vent(c, p, y + 0.111, 1.661, 1.445, 0.849, w.angle, 0xb3b9ba)
    if (c.detail) {
      c.cylinder(p, 0.453, y + 0.993, y + 1.045, 0x64716f, 'metal', 10)
      for (let k = 0; k < 2; k++) {
        const v = dir(w.angle + (k * Math.PI) / 2)
        c.line(plus(p, v, -0.394), plus(p, v, 0.394), y + 1.043, y + 1.071, 0.031, T.cap, 'metal', false)
      }
    }
  }
}

export function utilityRoom(
  w: Wall,
  y: number,
  x: number,
  d: number,
  width: number,
  depth: number,
  h: number,
) {
  plantRoom(w.c, w.p(x, -d), width, depth, y, h, w.angle, T.panel)
}

export function linearRoof(w: Wall, y: number, a: number, b: number, z: number, half: number) {
  const c = w.c
  w.box(a, b, y - 0.017, y + 0.162, -z - half, -z + half, T.panel)
  w.box(a + 0.097, b - 0.097, y + 0.158, y + 0.221, -z - half + 0.093, -z + half - 0.087, 0x7f9194, 'metal')
  const n = c.detail ? Math.max(2, Math.round((b - a) / 1.416)) : 3
  for (let i = 0; i <= n; i++) {
    const u = a + ((b - a) * i) / n
    w.box(u - 0.045, u + 0.045, y + 0.193, y + 0.289, -z - half, -z + half, T.trim, 'metal')
  }
}
