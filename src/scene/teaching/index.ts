/** Dedicated parametric models for the four public lecture buildings. */
import type { Group } from 'three'
import { Building } from './studio.ts'
export { makeTeachingClearMaterial } from './studio.ts'
import type { Place } from './studio.ts'
import { first, second } from './central.ts'
import { third, fourth } from './west.ts'

const create = { 1: first, 2: second, 3: third, 4: fourth } as const

/** Empty local-frame writer for reconstituting the embedded nameplates. */
export function makeTeachingCraft(place: Place, lod: 0 | 1) {
  return new Building(place, lod).c
}

export function buildTeaching(place: Place, lod: 0 | 1): Group {
  const h = new Building(place, lod)
  create[h.id](h)
  return h.finish()
}
