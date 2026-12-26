import { gymnasium } from './gym'
import { grandstand } from './stand'
import type { Group } from 'three'
import { Batch } from './batch'
import { basketball, tennis, volleyball } from './courts'
import { track } from './track'
import { Venue, type Barrier, type Court } from './venue'

function drawFields(fields: Court[], b: Batch | null, barriers: Barrier[] | null) {
  for (const f of fields) {
    const area = new Venue(f, b, barriers)
    if (f.profile === 'stadium') track(area)
    if (f.profile === 'basketball') basketball(area)
    if (f.profile === 'tennis') tennis(area)
    if (f.profile === 'volleyball') volleyball(area)
  }
}

export function sportsBarrierRecords(fields: any[]): Barrier[] {
  const barriers: Barrier[] = []
  drawFields(fields, null, barriers)
  return barriers
}

/** Only standalone pitch furniture. The gym and grandstand use campus.json solids. */
export function getSportsObstacles(fields: any[]): number[][][] {
  return sportsBarrierRecords(fields).map(({ polygon }) => polygon)
}

/** Positive X east, positive Z south, dimensions in metres. */
export function buildAthletics(fields: any[], stand: any, gym: any, lod: 0 | 1): Group {
  const b = new Batch(lod)
  drawFields(fields, b, null)
  if (stand) grandstand(b, stand)
  if (gym) gymnasium(b, gym)
  return b.finish()
}
