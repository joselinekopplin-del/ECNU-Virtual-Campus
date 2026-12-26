import type { Group } from 'three'
import type { Point } from '../../data'
import { Fabric } from '../bridges/fabric'
import { passages } from './plan'
import { buildTrack } from './track'
import { buildPassage } from './passage'
import { tunnelLighting } from './illumination'

export { railObstacles } from './track'
export { underpassDistance, underpassHeight, underpassSource } from './plan'

function* sections(rail: Point[][], lod: 0 | 1): Generator<'glyph' | void, Group> {
  const surface = new Fabric(lod)
  const parts = yield* buildTrack(rail, surface)
  const roofs = []
  for (const p of passages) {
    roofs.push(yield* buildPassage(surface, p))
    yield
  }
  const group = yield* surface.finish()
  group.name = '北侧铁路与下穿通道 · ' + (lod ? '近景' : '远景')
  for (const item of group.children) item.name = group.name + ' · ' + item.name.split(' · ').at(-1)
  yield* parts.attach(group)
  for (const roof of roofs) {
    if (!roof) continue
    group.add(roof)
    group.userData.triangles += (roof.geometry.index?.count ?? 0) / 3
  }
  tunnelLighting(group)
  return group
}

export function buildRailway(rail: Point[][], lod: 0 | 1): Group {
  const work = sections(rail, lod)
  for (;;) {
    const pass = work.next()
    if (pass.done) return pass.value
  }
}

/** Yield during track placement, tunnel shell construction and final buffer upload. */
export async function buildRailwayAsync(rail: Point[][], lod: 0 | 1 = 1): Promise<Group> {
  const work = sections(rail, lod)
  const host = globalThis as typeof globalThis & { scheduler?: { yield?: () => Promise<void> } }
  let start = performance.now(),
    longest = 0,
    chunks = 1
  for (;;) {
    const pass = work.next()
    const elapsed = performance.now() - start
    if (pass.done) {
      pass.value.userData.chunks = chunks
      pass.value.userData.longestChunkMs = Math.max(longest, elapsed)
      return pass.value
    }
    if (elapsed >= 3.5) {
      longest = Math.max(longest, elapsed)
      chunks++
      if (
        typeof requestAnimationFrame === 'function' &&
        typeof document !== 'undefined' &&
        !document.hidden
      )
        await new Promise<void>(ok => requestAnimationFrame(() => ok()))
      else if (host.scheduler?.yield) await host.scheduler.yield()
      else await new Promise<void>(resolve => setTimeout(resolve, 0))
      start = performance.now()
    }
  }
}
