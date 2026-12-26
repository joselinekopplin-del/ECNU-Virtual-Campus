import type { Group } from 'three'
import { Craft, tone, type V } from '../landmarks/craft.ts'
import { mix, span, type P, type Ring } from '../landmarks/plan.ts'
import { localOffset } from './plan'
import { buildTower } from './tower'
import { parking } from './parking'

export {
  getAdministrationSolids,
  getAdministrationParking,
  getAdministrationParkingObstacles,
} from './plan'

function courtyard(c: Craft) {
  // Existing lawn and terrace edges are maintained by the terrain builder.
  const lawn: Ring = [
    [132.65, 578.25],
    [138.2, 578.78],
    [141.97, 576.65],
    [143.4, 572.55],
    [143.03, 546],
    [141.06, 541.54],
    [137.31, 539.58],
    [113.31, 539.58],
    [107.75, 541.54],
    [106.32, 545.29],
    [109.02, 555.62],
    [114.56, 564.54],
    [122.27, 572.73],
  ]
  const ctr: P = [127.5, 556.8]
  for (let i = 0; i < lawn.length; i++) {
    const a = lawn[i],
      b = lawn[(i + 1) % lawn.length]
    c.line(a, b, 0.05, 0.166, 0.161, 0xb4b8a9, 'stone')
    if (i === 6 || i === 4 || i === 5) continue
    const p = mix(a, ctr, 0.04),
      q = mix(b, ctr, 0.04)
    const inner = mix(a, ctr, 0.102),
      other = mix(b, ctr, 0.102)
    const v = (pt: P, h: number): V => [pt[0], h, pt[1]]
    c.face([v(p, 0.11), v(p, 0.47), v(q, 0.47), v(q, 0.11)], 0x537746, 'stone', [
      p[0] - ctr[0],
      0,
      p[1] - ctr[1],
    ])
    c.face([v(inner, 0.11), v(inner, 0.42), v(other, 0.42), v(other, 0.11)], 0x476b3c, 'stone', [
      ctr[0] - inner[0],
      0,
      ctr[1] - inner[1],
    ])
    c.face([v(p, 0.47), v(q, 0.47), v(other, 0.42), v(inner, 0.42)], 0x61834c, 'stone', [0, 1, 0])
    if (c.detail) {
      const count = Math.ceil(span(p, q) / 0.46)
      for (let k = 0; k < count; k++) {
        const t = (k + 0.36) / count
        const r = mix(mix(p, q, t), mix(inner, other, t), 0.47 + 0.16 * Math.sin(k * 9.5 + i * 4.37))
        const light = tone(0x5f804e, 1 + 0.069 * Math.sin(7.59 * k + i * 2.4))
        const h = 0.58 + 0.05 * Math.sin(k * 3 + i * 7),
          radius = 0.4 + 0.037 * Math.cos(k + i * 7.3)
        const leaf = (j: number, at: number, y: number): V => {
          const alpha = (j * Math.PI) / 4 + k * 0.16
          return [r[0] + Math.cos(alpha) * radius * at, y, r[1] + Math.sin(alpha) * radius * at]
        }
        for (let j = 0; j < 8; j++) {
          const u = leaf(j, 1, 0.39),
            q = leaf(j + 1, 1, 0.39)
          const l = leaf(j, 0.7, h - 0.063),
            o = leaf(j + 1, 0.7, h - 0.063)
          c.face(
            [u, q, o, l],
            tone(light, 0.88),
            'stone',
            [u[0] - r[0], 0.7, u[2] - r[1]],
            [0.63, 0.66, 0.96, 1.0],
          )
          c.face([l, o, [r[0], h, r[1]]], light, 'stone', [0, 1, 0], [0.88, 1.04, 1.1])
        }
      }
    }
  }
}

/** Independent campus administration group in project coordinates.
 * The shared Craft writer supplies PBR batching, room lights and native Chinese signs. */
export function buildAdministration(place: any, lod: 0 | 1): Group {
  const c = new Craft('admin', {
    rings: place.rings.map((p: any) => p[0]),
    center: localOffset(place),
    height: place.height,
    angle: 0,
    lod,
  })
  buildTower(c, place)
  courtyard(c)
  parking(c)
  return c.finish()
}
