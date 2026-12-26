/** Shared metric writer for the four public teaching buildings.
 * Footprints stay in the campus coordinate system. All recesses point inward.
 */
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { Craft, Wall, tone, v3 } from '../landmarks/craft.ts'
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
  rot,
  span,
  sub,
  unit,
} from '../landmarks/plan.ts'
import type { P, Ring, LandmarkContext } from '../landmarks/plan.ts'
import { roofCoping, seams, vent } from '../landmarks/details.ts'
export { Wall, tone, v3, add, angleOf, circle, dir, mix, mul, normal, plus, span, sub, unit, seams, vent }
export type { P, Ring }

export type Place = {
  id: string
  name: string
  center: number[]
  height: number
  angle: number
  rings: number[][][][]
}
export type WingID = 1 | 2 | 3 | 4
export const ID = {
  w288190693: 1,
  w288190692: 2,
  w288190683: 3,
  w288190684: 4,
} as const
export const C = {
  red1: 0xc57960,
  red2: 0xbe725e,
  red3: 0xc37862,
  red4: 0xbd6d56,
  tile: 0xbd7058,
  seam: 0x935340,
  rust: 0x98513d,
  clay: 0xbc654e,
  pale: 0xe0e1db,
  paper: 0xe4e5df,
  stone: 0xb6b8b3,
  paving: 0xc4c1b8,
  coping: 0xc7caca,
  roof: 0xb9b8b1,
  glass: 0x637d88,
  frame: 0x3f5055,
  blue: 0x4b666e,
  deep: 0x32464c,
  bone: 0xd6d5cd,
  white: 0xe1e3dd,
  metal: 0x88969a,
  rail: 0xa5adaa,
  silver: 0xafb7b8,
  concrete: 0xb6b5ad,
  shadow: 0x303e41,
  duct: 0xc4c7c4,
  oak: 0xb88762,
  sign: 0x49453d,
  oxide: 0xb86953,
  canopy: 0x92978c,
  crimson: 0xad3045,
}

export interface Cut {
  edge: number
  x0: number
  x1: number
  depth: number
}

/** Stable vertices even if the OSM ring is reordered by a polygon tool. */
export function plan(place: Place, kind: WingID): Ring {
  const p = place.rings[0][0].map(([x, z]) => rot([x - place.center[0], z - place.center[1]], -place.angle))
  if (span(p[0], p[p.length - 1]) < 0.005) p.pop()
  if (area(p) > 0) p.reverse()
  const starts: Record<WingID, P> = {
    1: [-47.33, 27.64],
    2: [10.78, 5.9],
    3: [9.21, 14.14],
    4: [-6.09, 6.77],
  }
  const i = p.map(q => span(q, starts[kind])).reduce((j, d, k, dist) => (d < dist[j] ? k : j), 0)
  if (p.length !== [0, 12, 18, 15, 12][kind])
    throw new Error('Review the OSM corners for ' + place.id + ' before rebuilding this academic block')
  return [...p.slice(i), ...p.slice(0, i)]
}

/** Reused by the synchronous path and by the main-thread worker unpacker. */
export function makeTeachingClearMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.361,
    depthWrite: false,
    metalness: 0.14,
    roughness: 0.198,
    envMapIntensity: 1.29,
  })
  mat.name = 'teaching-clear'
  mat.userData.window = true
  return mat
}

export class Building {
  place: Place
  id: WingID
  ring: Ring
  c: Craft
  private clear: Craft
  near: boolean
  terracotta: number
  H: number
  floor: number
  under: number
  pitch: number
  constructor(place: Place, lod: 0 | 1) {
    this.place = place
    this.id = ID[place.id as keyof typeof ID]
    this.ring = plan(place, this.id)
    this.near = lod === 1
    this.terracotta = [0, C.red1, C.red2, C.red3, C.red4][this.id]
    this.H = place.height
    this.floor = [0, 1.015, 1.056, 0.903, 0.82][this.id]
    this.under = this.floor + 3.805
    this.pitch = (this.H - this.under - 0.745) / 3
    const ctx: LandmarkContext = {
      rings: place.rings[0],
      angle: place.angle,
      center: place.center,
      height: place.height,
      lod,
    }
    // The shared writer's admin mode accepts the supplied azimuth directly,
    // without a fixed local frame, gate lighting or any imported geometry.
    this.c = new Craft('admin', ctx)
    this.clear = new Craft('admin', ctx)
  }
  wall(edge: number) {
    return new Wall(this.c, this.ring[edge], this.ring[(edge + 1) % this.ring.length])
  }
  piece(edge: number, a: number, b: number, z = 0) {
    const w = this.wall(edge)
    return new Wall(this.c, w.p(a, z), w.p(b, z))
  }
  pane(w: Wall, a: number, b: number, lo: number, hi: number, z: number, col = C.glass) {
    if (this.near) this.clear.panel(w.p(a, z), w.p(b, z), lo, hi, col, 'metal', 0.72, 1.18)
    else w.panel(a, b, lo, hi, z, col, 'glass', 0.67, 1.12)
  }
  /** Return the footprint with true open bays removed, not a dark facade decal. */
  recesses(cuts: Cut[]): Ring {
    const ring: Ring = []
    for (let i = 0; i < this.ring.length; i++) {
      const w = this.wall(i)
      ring.push(w.a)
      const active = cuts.filter(c => c.edge === i).sort((a, b) => a.x0 - b.x0)
      let previous = 0
      for (const k of active) {
        if (k.x0 <= previous || k.x1 >= w.length || k.x1 <= k.x0 || k.depth <= 0)
          throw new Error('Invalid facade cut ' + this.place.id + ' / ' + i)
        ring.push(w.p(k.x0), w.p(k.x0, -k.depth), w.p(k.x1, -k.depth), w.p(k.x1))
        previous = k.x1
      }
    }
    return ring
  }
  shell(lower: Cut[], upper: Cut[] = []) {
    const c = this.c
    const ground = this.recesses(lower)
    const mass = this.recesses(upper)
    c.walls(ground, -0.105, this.under, this.terracotta, 'stone', false, 0.71, 1)
    c.walls(mass, this.under, this.H - 0.55, this.terracotta, 'stone', false, 0.85, 1)
    for (const cut of lower) {
      const w = this.piece(cut.edge, cut.x0, cut.x1)
      const x1 = cut.x1 - cut.x0
      c.face(
        [
          v3(w.a, this.under),
          v3(w.b, this.under),
          v3(w.p(x1, -cut.depth), this.under),
          v3(w.p(0, -cut.depth), this.under),
        ],
        C.pale,
        'stone',
        [0, -1, 0],
        [0.87, 0.87, 0.67, 0.67],
      )
    }
    c.cap(this.ring, this.H - 0.55, C.roof)
    if (upper.length) c.cap(this.ring, this.H - 0.584, C.pale, 'stone', false)
    roofCoping(c, this.ring, this.H - 0.546, 0.447, 0.227, C.coping, this.terracotta)
    // A distinct plinth and panel joint rhythm around the original exterior.
    for (let i = 0; i < this.ring.length; i++) {
      const w = this.wall(i)
      if (w.length < 0.81) continue
      const sections = (cuts: Cut[]) => {
        const out: number[][] = []
        let prev = 0
        for (const cut of cuts.filter(q => q.edge === i).sort((a, b) => a.x0 - b.x0)) {
          if (cut.x0 > prev + 0.06) out.push([prev, cut.x0])
          prev = cut.x1
        }
        if (w.length > prev + 0.06) out.push([prev, w.length])
        return out
      }
      for (const [u, v] of sections(lower)) {
        w.trim(u, v, -0.01, this.floor * 0.55, 0.003, 0.063, 0x8f796a, 'stone')
        if (this.near)
          seams(
            this.piece(i, u, v),
            this.floor * 0.56,
            this.under - 0.031,
            0.012,
            C.seam,
            1.692,
            0.928,
            0.011,
          )
      }
      for (const [u, v] of sections(upper)) {
        if (this.near)
          seams(this.piece(i, u, v), this.under, this.H - 0.583, 0.011, C.seam, 1.693, 0.921, 0.011)
      }
      w.trim(0, w.length, this.H - 0.609, this.H - 0.455, 0.019, 0.171, C.pale, 'stone')
    }
  }
  /** Flush, bilingual identification plaque with the diagonal ECNU motif. */
  plaque(w: Wall, x: number, d: number, y: number, wide = 1.28) {
    const a = x - wide * 0.5,
      b = x + wide * 0.5
    const h = wide * 1.91
    w.box(a, b, y, y + h, d - 0.131, d, 0xc9c7b5)
    const q = (s: number, t: number) => v3(w.p(s, d + 0.012), t)
    this.c.face(
      [q(a, y + 0.039), q(b, y + 0.039), q(b, y + wide * 0.816), q(a, y + wide * 0.065)],
      0xaeac9e,
      'stone',
    )
    this.c.face(
      [q(a, y + wide * 0.065), q(b, y + wide * 0.816), q(b, y + wide * 0.839), q(a, y + wide * 0.088)],
      0x756e5d,
      'metal',
    )
    w.label(
      a + 0.11 * wide,
      b - 0.11 * wide,
      y + h - wide * 0.337,
      y + h - wide * 0.158,
      d + 0.03,
      this.place.name,
      C.sign,
    )
    w.label(
      a + 0.117 * wide,
      b - 0.442 * wide,
      y + h - wide * 0.464,
      y + h - wide * 0.365,
      d + 0.03,
      'Academic',
      C.sign,
    )
    w.label(
      a + 0.117 * wide,
      b - 0.242 * wide,
      y + h - wide * 0.575,
      y + h - wide * 0.477,
      d + 0.03,
      'Building No.' + this.id,
      C.sign,
    )
  }
  finish(): Group {
    const root = this.c.finish(),
      prefix = 'teaching-' + this.id + (this.near ? '-near' : '-far')
    root.name = prefix
    root.userData.landmark = this.place.id
    root.userData.name = this.place.name
    const clear = this.clear.finish()
    for (const child of [...clear.children]) {
      if (!(child instanceof Mesh)) continue
      child.material.dispose()
      child.material = makeTeachingClearMaterial()
      child.renderOrder = 1
      child.castShadow = false
      child.receiveShadow = true
      root.add(child)
    }
    for (const m of root.children) {
      if (!(m instanceof Mesh)) continue
      const mat = m.material as MeshStandardMaterial
      mat.name = prefix + '-' + mat.name.split('-').pop()
      m.name = mat.name
      if (mat.map) mat.map.name = prefix + '-nameplate'
    }
    return root
  }
}
