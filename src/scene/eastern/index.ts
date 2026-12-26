/** Independent scene groups for Humanities, Law & Business, and Foreign Languages. */
import type { Group } from 'three'
import { Craft, context } from './base.ts'
import type { FacultyPlace } from './base.ts'
import { buildHumanities } from './humanities.ts'
import { buildFinance } from './finance.ts'
import { buildLanguage } from './language.ts'

const builders: Record<string, (c: Craft, p: FacultyPlace) => void> = {
  r3900454: buildHumanities,
  r7102102: buildFinance,
  w288190696: buildLanguage,
}

export function makeEasternCraft(place: FacultyPlace, lod: 0 | 1) {
  return new Craft('admin', context(place, lod))
}

export function buildEastern(place: FacultyPlace, lod: 0 | 1): Group {
  const c = makeEasternCraft(place, lod)
  const build = builders[place.id]
  if (!build) throw new Error('Unsupported eastern faculty building ' + place.id)
  build(c, place)
  const root = c.finish()
  root.name = 'eastern-' + place.id + (lod ? '-near' : '-far')
  root.userData.landmark = place.id
  root.userData.name = place.name
  for (const mesh of root.children) mesh.name = root.name + '-' + mesh.name.split('-').pop()
  return root
}
