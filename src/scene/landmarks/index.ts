/** Shared entry point for the runtime scene, static exporters and collision audits. */
import type { Group } from 'three'
import { Craft } from './craft.ts'
import { buildLibrary } from './library.ts'
import { buildPhysics } from './physics.ts'
import { buildSouthgate } from './southgate.ts'
import { buildWestgate } from './westgate.ts'
import { buildOptics } from './optics.ts'
import { buildUnion } from './union.ts'
import { buildXiayu } from './xiayu.ts'
import type { LandmarkKind, LandmarkContext } from './plan.ts'
export { getLandmarkFootprints } from './plan.ts'
export type { LandmarkKind, LandmarkContext } from './plan.ts'

const builders: Record<LandmarkKind, (c: Craft) => void> = {
  library: buildLibrary,
  physics: buildPhysics,
  southgate: buildSouthgate,
  westgate: buildWestgate,
  optics: buildOptics,
  union: buildUnion,
  xiayu: buildXiayu,
}

export function buildLandmark(kind: LandmarkKind, ctx: LandmarkContext): Group {
  const c = new Craft(kind, ctx)
  builders[kind](c)
  return c.finish()
}
