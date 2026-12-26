import type { Group } from 'three'
import { alignment, renderDecks, type Deck } from './alignment'
import { Bridge, Fabric } from './fabric'
import { modernBridge } from './modern'
import { shangyi } from './shangyi'
import { bankLine, WAVE_ID } from './waterfront-plan'
import { waterfront } from './waterfront'

export { bridgeObstacles, deckHeight } from './alignment'
export { waterfrontHeight, waterfrontObstacles, waterfrontReserve } from './waterfront-plan'
export type { Deck } from './alignment'

function* stages(decks: Deck[], lod: 0 | 1): Generator<'glyph' | void, Group> {
  const fabric = new Fabric(lod)
  for (const d of renderDecks(decks)) {
    const line = alignment(d)
    if (line.length < 0.5 || line.half <= 0) continue
    const builder = new Bridge(fabric, line)
    if (line.stone) yield* shangyi(builder)
    else yield* modernBridge(builder)
    if (d.id === WAVE_ID) yield* waterfront(new Bridge(fabric, bankLine))
    yield
  }
  return yield* fabric.finish()
}

/**
 * One static real-time mesh set for a chosen subset of the campus bridge data.
 * LOD 0 is the overview, LOD 1 includes surface grain, fixtures and stonework relief.
 * The caller owns the returned geometries, shared materials and their local textures.
 */
export function buildBridges(decks: Deck[], lod: 0 | 1): Group {
  const work = stages(decks, lod)
  for (;;) {
    const part = work.next()
    if (part.done) return part.value
  }
}

function yieldForInput(): Promise<void> {
  if (typeof requestAnimationFrame === 'function' && typeof document !== 'undefined' && !document.hidden) {
    return new Promise(resolve => requestAnimationFrame(() => resolve()))
  }
  return new Promise(resolve => setTimeout(resolve, 0))
}

/**
 * Time-slice a requested detail pass, keeping the current LOD visible until all
 * geometry is ready. The synchronous and incremental paths use identical builders.
 */
export async function buildBridgesAsync(decks: Deck[], lod: 0 | 1 = 1): Promise<Group> {
  const work = stages(decks, lod)
  let start = performance.now(),
    longest = 0,
    chunks = 1
  for (;;) {
    const part = work.next()
    const ms = performance.now() - start
    if (part.done) {
      part.value.userData.chunks = chunks
      part.value.userData.longestChunkMs = Math.max(ms, longest)
      return part.value
    }
    if (ms >= 3.4 || part.value === 'glyph') {
      longest = Math.max(ms, longest)
      await yieldForInput()
      ++chunks
      start = performance.now()
    }
  }
}
