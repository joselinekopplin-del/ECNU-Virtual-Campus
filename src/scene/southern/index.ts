import type { Group } from 'three'
import { Craft } from '../landmarks/craft.ts'
import { coast } from './coast'
import { greenChemistry } from './chemistry'

/** The worker restores the material class with Craft.material and passes
 * userData.signs to Craft.useLabels. All authored vertices and label anchors
 * are relative to the same projected building centre. */
export function buildSouthern(place: any, lod: 0 | 1): Group {
  const c = new Craft('admin', {
    center: place.center,
    angle: 0,
    height: place.height,
    rings: place.rings.map((p: number[][][]) => p[0]),
    lod,
  })
  switch (place.id) {
    case 'w539852471':
    case 'w539852472':
    case 'r9119286':
      coast(c, place)
      break
    case 'w1165002247':
      greenChemistry(c, place)
      break
    default:
      throw new Error('Unsupported southern campus feature ' + place.id)
  }
  const g = c.finish()
  g.name = place.id + '-' + (lod ? 'near' : 'far')
  g.userData.landmark = place.id
  for (const o of g.children) o.name = g.name + '-' + o.name.split('-').at(-1)
  return g
}
