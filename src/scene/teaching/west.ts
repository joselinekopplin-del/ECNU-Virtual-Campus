/**
 * West pair. The two dog-leg footprints nearly reverse one another.
 * Each retains its own measured bends, entrance recess and stair return.
 */
import { Building, C, Wall } from './studio.ts'
import type { Cut } from './studio.ts'
import {
  classrooms,
  plinth,
  roofBank,
  roofLight,
  roofLines,
  roofPlant,
  roundCore,
  stairSlots,
} from './facades.ts'
import { openGallery, portal, upperHall } from './halls.ts'

function thinCore(h: Building, w: Wall) {
  const x = w.length * 0.42
  w.panel(x - 0.463, x + 0.469, h.floor + 0.192, h.H - 0.978, 0.045, 0x46515b, 'metal')
  w.panel(x - 0.318, x + 0.313, h.floor + 0.416, h.H - 1.174, 0.063, C.glass, 'glass')
  w.trim(x - 0.587, x - 0.444, h.floor + 0.137, h.H - 0.924, 0.029, 0.139, C.pale, 'stone')
  for (let i = 1; i < 8; i++) {
    const y = h.floor + (i * (h.H - h.floor - 1.182)) / 8
    w.panel(x - 0.462, x + 0.444, y - 0.111, y + 0.096, 0.107, C.pale, 'metal')
  }
}

/** Deep white lintel lines turn the building corner at the end of a wing. */
function returns(h: Building, w: Wall, length: number, left: boolean) {
  for (let j = 0; j < 4; j++) {
    const y = h.under + h.pitch * j
    const a = left ? -0.153 : w.length - length
    const b = left ? length : w.length + 0.158
    w.trim(a, b, y - 0.159, y + 0.139, 0.031, 0.434, C.paper, 'stone')
  }
}

export function third(h: Building) {
  const main: Cut = { edge: 8, x0: 25.843, x1: 43.025, depth: 6.519 }
  const upper: Cut = { edge: 8, x0: 12.526, x1: 23.709, depth: 3.611 }
  const gate: Cut = { edge: 0, x0: 12.31, x1: 41.972, depth: 7.741 }
  const core: Cut = { edge: 14, x0: 24.674, x1: 34.381, depth: 3.952 }
  h.shell([main, gate, core], [upper])
  portal(h, main, 'round')
  upperHall(h, upper, 'shared')
  openGallery(h, gate, 5)
  openGallery(h, core, 2, true)
  roundCore(h, h.wall(10), 3.301)
  // North-facing entry by the shared path. White sun ledges and a shaded porch.
  classrooms(h, h.piece(8, 0.739, 11.765), 'ribbon', { count: 2, shade: true })
  classrooms(h, h.piece(8, 24.211, 45.908), 'library', { count: 3, shade: true })
  stairSlots(h, h.piece(8, 46.185, 51.694), false)
  plinth(h, h.piece(8, 0.881, 24.633), 'light', 4)
  plinth(h, h.piece(8, 43.636, 51.315), 'glass', 2)
  // Two different glass fields meet at the warm central pier. These sections
  // are particularly visible from the reconstructed Guanghua Gate.
  const south = h.wall(14)
  classrooms(h, h.piece(14, 0.853, 56.192), 'ivory', { count: 8 })
  stairSlots(h, h.piece(14, 56.829, south.length - 0.359))
  plinth(h, h.piece(14, 0.782, 23.911), 'slots', 4)
  plinth(h, h.piece(14, 34.935, 55.66), 'brick', 4)
  plinth(h, h.piece(14, 56.733, south.length - 0.314), 'slots', 2)
  const east = h.wall(0)
  thinCore(h, h.piece(0, 0.4, 4.781))
  stairSlots(h, h.piece(0, 4.692, 12.151), false)
  classrooms(h, h.piece(0, 12.436, 37.607), 'ivory', { count: 4 })
  stairSlots(h, h.piece(0, 38.146, 44.674), false)
  returns(h, east, 1.761, false)
  returns(h, h.wall(1), 1.481, true)
  plinth(h, h.piece(0, 4.685, 11.934), 'slots', 2)
  plinth(h, h.piece(0, 42.386, east.length - 0.487), 'slots', 1)
  // The northeast bar reads as a shorter run and bends away from the entry.
  classrooms(h, h.piece(4, 1.212, 33.788), 'ivory', { count: 5, shade: true })
  plinth(h, h.piece(4, 1.091, 32.384), 'glass', 5)
  thinCore(h, h.wall(6))
  stairSlots(h, h.piece(4, 34.09, 38.936), false)
  stairSlots(h, h.wall(3))
  stairSlots(h, h.piece(13, 1.659, 19.341))
  plinth(h, h.wall(13), 'slots', 3)
  const d = h.wall(13)
  d.trim(0.255, d.length - 0.316, h.H - 1.957, h.H - 1.253, 0.028, 0.164, C.paper, 'stone')
  d.panel(2.49, d.length - 2.336, h.H - 1.823, h.H - 1.414, 0.19, C.frame, 'metal')
  // Narrow roof house just west of the bend; serial ducts on the long wing.
  roofPlant(h, south, 52.073, 11.241, 9.071, 4.337, 1.889)
  roofPlant(h, h.wall(4), 8.741, 9.323, 5.294, 3.885, 1.157)
  roofLines(h, south, 4.161, 63.666, 4.185, 3)
  roofLines(h, east, 1.866, 42.347, 5.421, 2)
  roofBank(h, south, 9.21, 13.147, 5)
  roofLight(h, south, 32.013, 43.544, 10.414, 2.446)
}

export function fourth(h: Building) {
  const main: Cut = { edge: 0, x0: 16.205, x1: 34.84, depth: 6.684 }
  const upper: Cut = { edge: 0, x0: 5.959, x1: 15.691, depth: 3.746 }
  const river: Cut = { edge: 6, x0: 26.114, x1: 41.9, depth: 4.33 }
  const gallery: Cut = { edge: 7, x0: 6.633, x1: 28.619, depth: 4.274 }
  h.shell([main, river, gallery], [upper])
  portal(h, main, 'west')
  openGallery(h, river, 3, true)
  openGallery(h, gallery, 4)
  upperHall(h, upper, 'shared')
  roundCore(h, h.wall(2), 3.227)
  const east = h.wall(0)
  // White banding recedes at the glass stair volume seen on the eastern end.
  classrooms(h, h.piece(0, 0.444, 5.227), 'ivory', { count: 1 })
  classrooms(h, h.piece(0, 16.037, 43.024), 'ivory', { count: 4, shade: true })
  stairSlots(h, h.piece(0, 43.47, east.length - 0.227), false)
  plinth(h, h.piece(0, 0.478, 15.724), 'light', 3)
  plinth(h, h.piece(0, 35.321, 42.988), 'glass', 2)
  plinth(h, h.piece(0, 43.722, east.length - 0.397), 'slots', 1)
  east.trim(16.125, 34.978, h.under - 0.177, h.under + 0.123, -0.149, 0.706, 0xd0cdc1, 'stone')
  for (const u of [16.182, 34.86])
    east.trim(u - 0.125, u + 0.121, h.under - 0.127, h.H - 0.741, 0.123, 0.29, C.pale, 'stone')
  const west = h.wall(11)
  classrooms(h, h.piece(11, 1.403, 34.128), 'ivory', { count: 5 })
  plinth(h, h.piece(11, 1.195, 31.81), 'glass', 6)
  thinCore(h, h.piece(11, 35.111, 39.475))
  stairSlots(h, h.piece(11, 38.761, west.length - 0.481), false)
  plinth(h, h.piece(11, 38.728, west.length - 0.482), 'slots', 1)
  returns(h, west, 1.68, true)
  // River-facing elevation: the west and east arms have unequal setbacks.
  const north = h.wall(6),
    bend = h.wall(7)
  classrooms(h, h.piece(6, 1.105, 56.381), 'ivory', { count: 8 })
  stairSlots(h, h.piece(6, 57.439, north.length - 0.511))
  plinth(h, h.piece(6, 0.94, 25.057), 'brick', 5)
  plinth(h, h.piece(6, 42.682, 56.414), 'slots', 2)
  plinth(h, h.piece(6, 57.493, north.length - 0.816), 'slots', 2)
  classrooms(h, h.piece(7, 9.524, 38.865), 'ribbon', { count: 4, shade: true })
  stairSlots(h, h.piece(7, 0.875, 8.855), false)
  thinCore(h, h.piece(7, 39.261, bend.length - 0.496))
  plinth(h, h.piece(7, 29.69, 38.415), 'light', 2)
  returns(h, bend, 1.802, false)
  returns(h, h.wall(8), 1.67, true)
  stairSlots(h, h.piece(10, 0.648, 16.15), true)
  stairSlots(h, h.wall(5), false)
  plinth(h, h.wall(10), 'slots', 2)
  // The roof landing differs from the corresponding room on the third building.
  roofPlant(h, north, 39.516, 9.931, 10.023, 4.72, 2.027)
  roofLight(h, east, 9.518, 20.532, 6.73, 3.107)
  roofLines(h, north, 2.756, 65.68, 4.011)
  roofLines(h, west, 3.834, 43.584, 4.013)
  roofBank(h, north, 6.652, 5.552, 5)
  roofBank(h, west, 16.472, 12.159, 4)
}
