/** Academic Buildings 1 and 2, east of the library. */
import { Building, C, Wall } from './studio.ts'
import type { Cut } from './studio.ts'
import { classrooms, plinth, stairSlots, roofPlant, roofBank, roofLight, roofLines } from './facades.ts'
import { openGallery, portal, upperHall } from './halls.ts'

/** Three-sided projecting window adjacent to the north entry. */
function cornerBay(h: Building, w: Wall, depth: number) {
  const c = h.c,
    L = w.length
  const q = [w.p(0), w.p(0.296, depth), w.p(L - 0.296, depth), w.p(L)]
  c.solid(q, 1.808, h.H - 1.292, 0x435761, 'metal', 0x879294)
  for (let i = 0; i < 3; i++) {
    const f = new Wall(c, q[i], q[i + 1])
    const n = i === 1 ? 3 : 1
    const width = f.length / n
    for (let k = 0; k < 4; k++) {
      const y = 1.964 + (k * (h.H - 3.294)) / 4
      const t = 1.964 + ((k + 1) * (h.H - 3.294)) / 4
      for (let j = 0; j < n; j++) {
        f.panel(
          j * width + 0.047,
          (j + 1) * width - 0.047,
          y,
          t - 0.083,
          0.046,
          0x536c76,
          (k + j) % 4 ? 'glass' : 'metal',
          0.726,
          1.124,
        )
      }
      f.trim(0, f.length, y - 0.093, y + 0.021, 0.019, 0.101, C.frame)
      f.panel(0, f.length, t - 0.866, t - 0.827, 0.094, C.frame, 'metal')
    }
  }
}

function brickScreen(h: Building, w: Wall, num: number) {
  const L = w.length
  w.panel(0, L, 0.351, h.H - 0.57, 0.016, h.terracotta, 'stone', 0.78, 1)
  for (let i = 0; i < num; i++) {
    const x = ((i + 0.5) * L) / num
    w.trim(x - 0.133, x + 0.133, h.floor, h.H - 0.981, 0.017, 0.273, C.paper, 'stone')
    if (h.near) {
      const u = x - 0.217
      w.panel(u - 0.131, u + 0.131, 2.937, h.H - 1.711, 0.035, 0x593d34, 'metal')
    }
  }
}

export function first(h: Building) {
  const c = h.c,
    f = h.under
  const port: Cut = { edge: 7, x0: 30.965, x1: 38.346, depth: 6.076 }
  const lounge: Cut = { edge: 7, x0: 47.963, x1: 76.38, depth: 6.67 }
  const shortBar: Cut = { edge: 6, x0: 16.735, x1: 36.841, depth: 5.466 }
  const south: Cut = { edge: 1, x0: 19.114, x1: 35.556, depth: 4.384 }
  const lobby: Cut = { edge: 7, x0: 30.965, x1: 38.346, depth: 3.973 }
  const study: Cut = { edge: 6, x0: 20.184, x1: 33.512, depth: 3.633 }
  h.shell([port, lounge, shortBar, south], [lobby, study])
  // The north side encloses the lawn. The stair entrance is narrower than
  // the glass study room converted from the open ground-floor hall.
  portal(h, port, 'six')
  portal(h, lounge, 'shared')
  openGallery(h, shortBar, 4)
  openGallery(h, south, 3)
  upperHall(h, lobby, 'glass')
  upperHall(h, study, 'shared')
  const w = h.wall(7)
  const L = w.length
  h.plaque(w, 41.161, 0.253, 0.087, 1.258)
  // Warm tile to both sides of the six-pane stair entrance, and a vertical
  // white reveal running down to its left cheek.
  classrooms(h, h.piece(7, 1.429, 22.576), 'brick', { count: 3 })
  stairSlots(h, h.piece(7, 22.815, 27.406))
  plinth(h, h.piece(7, 1.369, 23.241), 'brick', 4)
  plinth(h, h.piece(7, 23.669, 27.176), 'slots', 1)
  w.trim(29.069, 29.346, 0.529, h.H - 0.751, 0.015, 0.126, C.paper, 'stone')
  cornerBay(h, h.piece(7, 43.776, 45.835), 0.909)
  classrooms(h, h.piece(7, 48.068, 76.283), 'brick', { count: 4 })
  w.trim(47.497, 76.792, f - 0.049, f + 0.457, 0.016, 0.17, 0xcc775a, 'stone')
  stairSlots(h, h.piece(7, 77.366, L - 1.079), false)
  plinth(h, h.piece(7, 77.148, L - 1.132), 'brick', 2)
  const east = h.wall(6)
  classrooms(h, h.piece(6, 1.11, 18.681), 'studios', { count: 3 })
  classrooms(h, h.piece(6, 35.218, east.length - 1.747), 'brick', { count: 4 })
  plinth(h, h.piece(6, 1.025, 16.301), 'glass', 3)
  plinth(h, h.piece(6, 37.156, east.length - 1.035), 'light', 4)
  for (const u of [19.094, 34.29])
    east.trim(u - 0.186, u + 0.186, f, h.H - 0.885, 0.014, 0.179, C.pale, 'stone')
  // Long southern classroom bar and its taller stair spine.
  const southWall = h.wall(1)
  classrooms(h, h.piece(1, 1.246, 27.162), 'ribbon', { count: 4 })
  classrooms(h, h.piece(1, 36.735, southWall.length - 1.171), 'brick', { count: 6 })
  stairSlots(h, h.piece(1, 28.321, 35.944), false)
  plinth(h, h.piece(1, 1.139, 18.847), 'glass', 3)
  plinth(h, h.piece(1, 36.116, southWall.length - 1.287), 'brick', 7)
  for (const u of [27.706, 36.334])
    southWall.trim(u - 0.134, u + 0.134, 0.49, h.H - 0.65, 0.009, 0.179, C.oxide, 'stone')
  classrooms(h, h.piece(11, 0.918, 22.217), 'ribbon', { count: 3 })
  plinth(h, h.piece(11, 0.886, 22.109), 'light', 4)
  for (const i of [2, 4, 5]) {
    const face = h.wall(i)
    if (i === 4) {
      classrooms(h, h.piece(i, 1.027, 24.591), 'studios', { count: 4 })
      classrooms(h, h.piece(i, 32.938, face.length - 0.998), 'brick', { count: 4 })
      stairSlots(h, h.piece(i, 25.3, 32.084))
    } else if (i === 5) {
      classrooms(h, h.piece(i, 1.283, face.length - 1.135), 'ribbon', { count: 5 })
      face.trim(0.31, face.length - 0.31, f - 0.036, f + 0.341, 0.014, 0.288, C.paper, 'stone')
    } else {
      classrooms(h, h.piece(i, 0.92, face.length - 0.971), 'ivory', { count: 3 })
    }
    plinth(h, h.piece(i, 0.82, face.length - 0.79), i === 2 ? 'light' : 'brick')
  }
  stairSlots(h, h.wall(8), true)
  brickScreen(h, h.wall(10), 2)
  // Linear rooftop features align with the long wings of the L.
  roofPlant(h, w, 33.824, 8.933, 9.616, 5.253, 2.303)
  roofPlant(h, w, 79.677, 8.846, 6.967, 4.996, 1.641)
  roofPlant(h, east, 9.673, 12.078, 7.779, 4.881, 1.676)
  roofLight(h, east, 16.717, 42.365, 12.452, 4.935)
  roofLight(h, w, 45.235, 65.934, 10.616, 2.921)
  roofLines(h, w, 4.125, 83.663, 5.334)
  roofLines(h, east, 6.142, 49.292, 6.894)
  roofBank(h, southWall, 38.704, 5.819, 7)
  roofBank(h, h.wall(4), 22.68, 5.516, 5)
  if (h.near) {
    const long = w.p(42.646, -3.248)
    c.box(...long, 3.837, 0.583, h.H - 0.528, h.H + 0.033, C.duct, 'metal', w.angle)
    for (let j = 0; j < 9; j++) {
      const x = 6.31 + j * 3.665
      east.box(x - 0.019, x + 0.019, h.H - 0.53, h.H - 0.482, -24.168, -1.849, C.stone, 'stone')
    }
  }
}

export function second(h: Building) {
  const w = h.wall(17),
    H = h.H,
    f = h.under
  const main: Cut = { edge: 17, x0: 48.553, x1: 74.824, depth: 7.052 }
  const secondLobby: Cut = { edge: 17, x0: 53.346, x1: 70.375, depth: 4.23 }
  const northPortal: Cut = { edge: 11, x0: 5.835, x1: 19.031, depth: 4.931 }
  const east: Cut = { edge: 0, x0: 1.626, x1: 20.918, depth: 5.428 }
  h.shell([main, northPortal, east], [secondLobby])
  portal(h, main, 'square')
  portal(h, northPortal, 'shared')
  openGallery(h, east, 3)
  upperHall(h, secondLobby, 'shared')
  // Red overhang above the square silver columns, flush with the projected
  // south elevation in the photograph of the main glazed entrance.
  w.trim(main.x0 - 0.098, main.x1 + 0.117, f - 0.084, f + 0.762, -0.052, 0.129, h.terracotta, 'stone')
  w.trim(main.x0 - 0.081, main.x1 + 0.127, f - 0.081, f + 0.098, 0.086, 0.238, 0xa85540, 'stone')
  if (h.near)
    for (let i = 0; i < 14; i++) {
      const x = main.x0 + ((i + 0.5) * (main.x1 - main.x0)) / 14
      w.panel(x - 0.011, x + 0.011, f + 0.032, f + 0.762, 0.147, 0x965143)
    }
  classrooms(h, h.piece(17, 1.932, 31.44), 'brick', { count: 4 })
  classrooms(h, h.piece(17, 36.998, 51.355), 'brick', { count: 2 })
  stairSlots(h, h.piece(17, 31.529, 36.097), false)
  plinth(h, h.piece(17, 1.227, 47.759), 'brick', 7)
  w.trim(34.362, 34.655, 0.619, H - 0.651, 0.023, 0.217, C.bone, 'stone')
  classrooms(h, h.piece(0, 0.579, 21.599), 'ribbon', { count: 3, shade: true })
  // Recessed east corner and a shorter forward-projecting auditorium bay.
  for (const i of [2, 3, 5]) {
    const s = h.wall(i)
    if (i === 2) {
      classrooms(h, h.piece(i, 1.264, s.length - 1.925), 'ribbon', { count: 3 })
      plinth(h, h.piece(i, 0.911, s.length - 1.753), 'glass', 4)
      for (const u of [7.071, 13.006, 18.065])
        s.trim(u - 0.133, u + 0.139, h.floor, H - 0.897, 0.073, 0.29, C.pale, 'metal')
    } else {
      stairSlots(h, h.piece(i, 1.131, s.length - 1.213), i === 5)
      plinth(h, s, 'slots', 3)
    }
  }
  const rear = h.wall(8)
  classrooms(h, h.piece(8, 0.867, rear.length - 0.932), 'brick', { count: 5 })
  plinth(h, h.piece(8, 0.778, rear.length - 0.887), 'slots', 6)
  classrooms(h, h.piece(11, 1.085, h.wall(11).length - 0.794), 'studios', { count: 6 })
  plinth(h, h.piece(11, 19.524, 39.772), 'brick', 3)
  classrooms(h, h.piece(15, 0.737, h.wall(15).length - 1.039), 'brick', { count: 4 })
  plinth(h, h.piece(15, 0.696, h.wall(15).length - 0.73), 'brick', 4)
  stairSlots(h, h.wall(6))
  stairSlots(h, h.wall(13), false)
  stairSlots(h, h.wall(16))
  brickScreen(h, h.wall(1), 2)
  // The roof follows both arms of the bent plan.
  roofPlant(h, w, 29.955, 11.127, 8.911, 4.722, 1.938)
  roofPlant(h, w, 64.907, 9.576, 9.897, 5.289, 2.054)
  roofPlant(h, h.wall(2), 14.035, 10.779, 6.334, 4.25, 1.777)
  roofLight(h, w, 43.451, 56.823, 11.966, 2.737)
  roofBank(h, w, 5.071, 4.217, 6)
  roofBank(h, h.wall(2), 3.464, 4.501, 4)
  roofLines(h, w, 1.965, 74.381, 5.522)
  roofLines(h, h.wall(8), 3.042, 32.773, 4.549)
}
