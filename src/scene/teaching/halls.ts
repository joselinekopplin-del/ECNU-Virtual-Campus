/** Recessed entrances and the glass-enclosed shared teaching areas. */
import { Building, C, Wall, tone } from './studio.ts'
import type { Cut } from './studio.ts'
import { handrail, stair } from '../landmarks/details.ts'

/** Furniture is shallow interior geometry visible through near-level panes.
 * It is an interpretation of the university's 2020 renovation photographs.
 */
function studyBay(
  h: Building,
  w: Wall,
  low: number,
  hi: number,
  depth: number,
  front: number,
  mode: 'class' | 'foyer' | 'stair',
) {
  const c = h.c,
    L = w.length
  if (!h.near) return
  const back = -depth + 0.097,
    shade = mode === 'class' ? 0xbcc5c3 : 0xd4d0bb
  w.panel(0.024, L - 0.018, low, hi, back, shade, 'stone', 0.55, 0.91)
  w.box(0, L, low - 0.196, low, back, front + 0.013, 0x9f9f94, 'stone')
  w.box(0, L, hi - 0.169, hi, back, front + 0.048, mode === 'class' ? 0x63717c : 0xc1beb5, 'stone')
  const n = Math.max(1, Math.min(7, Math.floor(L / 2.25)))
  const mid = (front + back) * 0.5
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) * L) / n
    w.box(u - 0.754, u + 0.754, hi - 0.193, hi - 0.167, mid - 0.092, mid + 0.093, 0xe5e4d5, 'lamp')
  }
  if (mode === 'class') {
    w.panel(L * 0.25, L * 0.75, low + 0.983, low + 2.558, back + 0.04, 0x3e5556, 'metal')
    if (h.id === 4) w.panel(L * 0.39, L * 0.61, low + 1.049, low + 2.28, back + 0.054, 0x243337, 'metal')
    const chair = h.id === 4 ? 0xd6814c : h.id === 1 ? 0xce6050 : 0xd8d8ce
    for (let j = 0; j < 2; j++) {
      const x0 = 0.533 + (j * (L - 0.933)) / 2,
        x1 = x0 + (L - 1.016) * 0.44
      w.box(x0, x1, low + 0.716, low + 0.814, front - 1.455, front - 0.833, 0xe2d9bc)
      const m = Math.max(1, Math.round((x1 - x0) / 1.16))
      for (let k = 0; k < m; k++) {
        const u = x0 + ((k + 0.5) * (x1 - x0)) / m
        w.box(u - 0.233, u + 0.233, low + 0.408, low + 0.892, front - 0.583, front - 0.519, chair)
        w.box(u - 0.241, u + 0.241, low + 0.375, low + 0.453, front - 1.025, front - 0.531, chair)
        w.box(
          u - 0.032,
          u + 0.032,
          low + 0.019,
          low + 0.383,
          front - 0.701,
          front - 0.652,
          0x777c79,
          'metal',
        )
        if (k % 2 === 0)
          w.box(
            u - 0.044,
            u + 0.044,
            low + 0.013,
            low + 0.719,
            front - 1.114,
            front - 1.047,
            0x616d68,
            'metal',
          )
      }
    }
  } else if (mode === 'foyer') {
    if (h.id === 1) {
      if (L > 13) {
        const c = h.c
        for (let i = 0; i < 4; i++) {
          const u = 3.06 + (i * (L - 6.12)) / 3
          const p = w.p(u, mid)
          // Circular ceiling fixtures and suspended cables.
          for (let j = 0; j < 18; j++) {
            const a = (j * Math.PI) / 9,
              b = ((j + 1) * Math.PI) / 9
            c.line(
              [p[0] + 0.713 * Math.cos(a), p[1] + 0.713 * Math.sin(a)],
              [p[0] + 0.713 * Math.cos(b), p[1] + 0.713 * Math.sin(b)],
              hi - 0.622,
              hi - 0.542,
              0.077,
              0xf0efe0,
              'lamp',
            )
          }
          w.box(u - 0.013, u + 0.013, hi - 0.545, hi - 0.14, mid - 0.713, mid - 0.683, C.frame, 'metal')
          w.box(u - 0.013, u + 0.013, hi - 0.545, hi - 0.14, mid + 0.683, mid + 0.713, C.frame, 'metal')
          w.box(u - 1.02, u + 1.02, low + 0.671, low + 0.753, front - 1.394, front - 0.496, 0xd0c7b4)
          for (const s of [-1, 1]) {
            const a = u + 0.77 * s
            w.box(
              a - 0.031,
              a + 0.031,
              low + 0.014,
              low + 0.681,
              front - 0.955,
              front - 0.905,
              C.rail,
              'metal',
            )
            w.box(a - 0.224, a + 0.224, low + 0.396, low + 0.895, front - 0.452, front - 0.374, 0xc95448)
          }
        }
      }
      for (const x of [L * 0.29, L * 0.66]) {
        w.box(x - 0.783, x + 0.783, low + 0.079, low + 0.444, mid - 0.218, mid + 0.419, 0xb96648)
        w.box(x - 0.791, x + 0.791, low + 0.424, low + 0.861, mid - 0.225, mid - 0.073, 0xd7794f)
      }
      w.box(0.225, 1.541, low + 0.011, low + 1.248, back + 0.18, back + 0.61, C.bone)
      for (let j = 0; j < 4; j++)
        w.panel(0.312, 1.474, low + 0.186 + j * 0.251, low + 0.386 + j * 0.251, back + 0.622, 0xa68a62)
    } else {
      w.box(L * 0.109, L * 0.31, low + 0.067, low + 1.132, back + 0.41, back + 0.771, C.pale)
      w.box(L * 0.109, L * 0.31, low + 1.132, low + 1.203, back + 0.356, back + 0.823, 0xb69b76)
      const t = new Wall(c, w.p(L * 0.816, back + 0.131), w.p(L * 0.954, back + 0.131))
      stair(t, low + 0.023, low + 1.483, Math.max(0.617, front - back - 0.52), 9, 0xb1afa4, [], 0, false)
      w.panel(0.7, L * 0.32, low + 1.362, low + 2.268, back + 0.028, 0xa17860)
    }
  } else {
    const run = Math.min(L - 0.93, 4.491)
    for (let j = 0; j < 11; j++) {
      const x = 0.479 + (j * run) / 11
      w.box(x, x + run / 11, low, low + 0.156 * (j + 1), back + 0.14, front - 0.31, 0xadada6)
    }
    handrail(
      c,
      w.p(0.515, front - 0.367),
      w.p(0.48 + run, front - 0.367),
      low + 0.157,
      low + 1.763,
      0.811,
      1.531,
      C.silver,
      2,
    )
  }
}

function glazing(
  h: Building,
  w: Wall,
  lo: number,
  hi: number,
  depth: number,
  n: number,
  door: boolean,
  red: boolean,
  slim = false,
) {
  const L = w.length,
    pitch = L / n
  const bar = door ? lo + 2.578 : lo + (hi - lo) * 0.702
  for (let i = 0; i < n; i++) {
    const x = i * pitch
    const clear = door && Math.abs(i + 0.5 - n / 2) <= 1.53
    h.pane(w, x + 0.021, x + pitch - 0.021, lo + 0.052, hi - 0.074, depth, clear ? 0x718e91 : 0x587885)
    const span = slim ? 0.023 : 0.036
    w.trim(x - span, x + span, lo, hi, depth + 0.004, depth + (slim ? 0.082 : 0.115), C.frame)
    if (clear && h.near) {
      const u = (i + n / 2) % 2 === 0 ? x + pitch - 0.151 : x + 0.151
      w.trim(u - 0.019, u + 0.019, lo + 0.735, lo + 1.514, depth + 0.066, depth + 0.236, 0xdedccf)
      for (const y of [lo + 0.869, lo + 1.434])
        w.box(u - 0.025, u + 0.025, y - 0.021, y + 0.021, depth + 0.027, depth + 0.201, C.silver, 'metal')
      w.panel(x + 0.067, x + pitch - 0.067, lo + 0.055, lo + 0.114, depth + 0.037, C.rail, 'metal')
    }
    if (!clear && h.near) {
      if (i % 2 === 1)
        w.panel(
          x + 0.024,
          x + pitch - 0.024,
          bar + 0.063,
          hi - 0.111,
          depth - 0.028,
          tone(0x829398, 0.824 + (i % 4) * 0.039),
          'metal',
        )
      w.panel(x, x + pitch, lo + 0.759, lo + 0.812, depth + 0.069, C.frame, 'metal')
    }
  }
  w.trim(L - 0.034, L + 0.038, lo, hi, depth + 0.007, depth + 0.126, C.frame)
  for (const y of [lo + 0.01, bar, hi - 0.054])
    w.trim(0, L, y, y + 0.054, depth + 0.022, depth + 0.099, C.frame)
  if (red) {
    w.panel(0.031, L - 0.031, lo + 1.107, lo + 1.225, depth + 0.042, C.crimson, 'stone')
    if (h.near) {
      const step = Math.max(0.294, L / 84)
      for (let u = 0.151; u < L - 0.073; u += step)
        w.panel(u, u + 0.035, lo + 1.148, lo + 1.19, depth + 0.048, 0xe0d1b4, 'stone')
    }
  }
}

/** Glass entrance hall, viewed across steps that terminate within the footprint. */
export function portal(h: Building, cut: Cut, style: 'six' | 'square' | 'round' | 'shared' | 'west') {
  const w = h.piece(cut.edge, cut.x0, cut.x1),
    L = w.length,
    c = h.c,
    f = h.floor
  const six = style === 'six',
    square = style === 'square',
    side = style === 'shared',
    arch = style === 'round'
  const run = six ? 2.015 : side ? 1.872 : square ? 2.364 : 2.133
  const back = side ? -2.289 : six ? -2.704 : square ? -3.691 : -3.53
  const start = side ? 0.148 : 0.209
  const tilt = h.under - 0.056
  const n = six ? 6 : Math.max(8, Math.round(L / 1.472 / 2) * 2)
  w.panel(0, L, f, tilt, -cut.depth + 0.044, C.bone, 'stone', 0.63, 0.89)
  if (h.near) studyBay(h, w, f, tilt, cut.depth, back, 'foyer')
  else w.box(0, L, f - 0.335, f, -cut.depth + 0.005, back, 0xbab9af)
  glazing(h, w, f, tilt, back, n, !side, true)
  w.box(0, L, -0.067, f, back + 0.009, -run + 0.008, 0xc7c4ba)
  const flight = new Wall(c, w.p(start, -run), w.p(L - start, -run))
  stair(
    flight,
    0.104,
    f,
    run - 0.043,
    six ? 7 : 6,
    style === 'six' ? 0xb6b4a9 : 0xd1d0c8,
    arch ? [0.197, L - start * 2 - 0.199] : [],
    0,
    arch,
  )
  for (const u of [0.074, L - 0.074]) {
    w.box(u - 0.107, u + 0.107, 0.069, f + 0.111, -run - 0.19, -0.03, six ? 0xa3644e : C.stone)
  }
  if (six) {
    // Suspended glass canopy and the characteristic red sandstone stair cheeks.
    w.box(-0.132, L + 0.132, tilt - 0.162, tilt + 0.053, back - 0.062, -0.147, 0x789293, 'metal')
    for (let i = 0; i < 6; i++) {
      const u = 0.121 + (i * (L - 0.242)) / 5
      w.box(u - 0.051, u + 0.051, tilt - 0.257, tilt + 0.037, back - 0.074, -0.188, C.metal, 'metal')
    }
    for (const x of [0.164, L - 0.164]) {
      w.box(x - 0.167, x + 0.167, 0.082, f + 0.131, -run - 0.313, -0.011, 0xab634c)
      w.box(x - 0.178, x + 0.178, f + 0.131, f + 0.209, -run - 0.341, -0.007, 0xb07658)
    }
    w.trim(-0.043, 0.108, f, tilt, back, -0.032, 0xad6d58, 'stone')
  } else if (arch) {
    w.box(-0.123, L + 0.123, tilt - 0.414, tilt - 0.051, back - 0.139, 0.656, 0x958875, 'metal')
    w.box(-0.163, L + 0.161, tilt - 0.436, tilt - 0.402, back - 0.163, 0.693, 0x655e52, 'metal')
    for (const u of [1.61, L - 1.61]) {
      c.cylinder(w.p(u, -2.308), 0.457, f, tilt - 0.398, 0xc6bdab, 'stone', h.near ? 18 : 9, false)
      c.cylinder(w.p(u, -2.308), 0.502, f, f + 0.093, C.frame, 'metal', 12, false)
    }
    w.box(-0.084, 0.743, 0.023, tilt, -3.249, 0.173, C.stone)
    w.panel(-0.016, 0.696, 1.12, 1.486, 0.191, 0xe4e1ce)
    w.label(0.004, 0.671, 1.204, 1.34, 0.223, h.place.name, 0x263968)
    if (h.near)
      for (let i = 0; i < 5; i++) {
        const p = w.p(((i + 0.52) * L) / 5, -0.837)
        c.cylinder(p, 0.141, tilt - 0.458, tilt - 0.405, 0xf2deac, 'lamp', 10)
      }
  } else {
    const pieces = side ? 5 : square ? 5 : 3
    const widths = side ? 0.345 : square ? 0.508 : 0.42
    for (let j = 0; j <= pieces; j++) {
      const u = 0.462 + (j * (L - 0.924)) / pieces
      w.box(
        u - widths,
        u + widths,
        f + 0.02,
        tilt + 0.069,
        -run - 1.071,
        -run - 0.089,
        side ? 0xe2e4df : 0xd2d8d7,
        'stone',
      )
      w.box(
        u - widths - 0.025,
        u + widths + 0.025,
        f,
        f + 0.137,
        -run - 1.086,
        -run - 0.065,
        C.metal,
        'metal',
      )
      if (h.near) {
        for (let k = 1; k < 3; k++) {
          const y = f + (k * (tilt - f)) / 3
          w.panel(u - widths, u + widths, y - 0.011, y + 0.011, -run - 0.078, 0x687579, 'metal')
        }
        w.panel(u - 0.011, u + 0.011, f + 0.14, tilt, -run - 0.074, 0x717875, 'metal')
      }
    }
    if (h.near)
      for (let i = 1; i <= 6; i++) {
        const u = (i * L) / 7
        w.box(u - 0.031, u + 0.031, tilt - 0.019, tilt + 0.029, back - 0.11, -0.024, C.metal, 'metal')
      }
  }
  if (side && h.id === 1 && h.near) {
    // Frosted points on the first building's converted study-room glass.
    for (let i = 0; i < 174; i++)
      for (let j = 0; j < 13; j++) {
        const u = ((i + 0.5) * L) / 174,
          y = f + 0.194 + j * 0.1531
        if (Math.abs(y - (f + 1.166)) < 0.081) continue
        w.panel(u - 0.012, u + 0.012, y - 0.012, y + 0.012, back + 0.035, 0xc0c7c5, 'metal')
      }
  }
  if (!side && !arch) {
    const x = style === 'square' ? L - 1.387 : 0.784
    if (!six) h.plaque(w, x, -0.117, 0.121, 1.214)
    else {
      w.panel(0.084, 0.966, f + 0.957, f + 1.516, back + 0.159, 0xe1e1d6)
      w.label(0.136, 0.913, f + 1.112, f + 1.299, back + 0.185, h.place.name, 0x384c55)
    }
  }
}

export function upperHall(h: Building, cut: Cut, style: 'glass' | 'shared' | 'stair') {
  const w = h.piece(cut.edge, cut.x0, cut.x1),
    L = w.length
  const front = style === 'glass' ? -0.078 : style === 'stair' ? -0.374 : -0.249
  for (let j = 0; j < 3; j++) {
    const y = h.under + j * h.pitch
    const roof = y + h.pitch
    const lo = y + 0.274,
      hi = roof - 0.217
    if (h.near) studyBay(h, w, lo, hi, cut.depth, front - 0.021, style === 'stair' ? 'stair' : 'class')
    w.panel(0, L, y - 0.014, y + 0.298, front + 0.017, style === 'glass' ? 0x768a8e : C.pale, 'metal')
    w.panel(0, L, hi, roof, front + 0.021, 0xa5b2b0, 'metal')
    const panes = Math.max(4, Math.round(L / (style === 'glass' ? 1.214 : 1.529)))
    glazing(h, w, lo, hi, front, panes, false, false, true)
    if (j > 0 && style === 'shared') w.trim(0, L, y - 0.086, y + 0.23, -0.198, 0.167, C.pale, 'stone')
    if (style === 'stair')
      handrail(h.c, w.p(0, front - 0.289), w.p(L, front - 0.289), lo, lo, 0.821, 2.044, C.rail, 3)
  }
  const end = h.H - 0.745
  w.panel(0, L, end, h.H - 0.556, front, C.rail, 'metal')
  if (style === 'shared') {
    const n = Math.max(2, Math.round(L / 5.722))
    for (let i = 0; i <= n; i++) {
      const u = (i * L) / n
      w.trim(u - 0.103, u + 0.103, h.under, h.H - 0.581, front - 0.033, 0.118, C.paper, 'metal')
    }
  }
}

/** Tall shaded arcade with a distinct background elevation, floor and soffit. */
export function openGallery(h: Building, cut: Cut, count: number, round = false) {
  const w = h.piece(cut.edge, cut.x0, cut.x1),
    L = w.length,
    c = h.c
  const depth = cut.depth
  w.box(0, L, -0.07, 0.206, -depth, 0.041, 0xa3a198)
  w.panel(0, L, 0.211, h.under - 0.051, -depth + 0.025, 0x7b6054, 'stone', 0.695, 0.84)
  w.trim(-0.027, L + 0.027, h.under - 0.232, h.under + 0.09, -0.384, 0.152, C.bone, 'stone')
  for (let i = 0; i < count; i++) {
    const bay = L / count
    const a = i * bay,
      b = (i + 1) * bay
    const x = (a + b) * 0.5
    if (i % 3 !== 1) {
      w.panel(a + 0.31, b - 0.31, 0.564, h.under - 0.421, -depth + 0.066, 0x38505a, 'glass', 0.611, 0.909)
      if (h.near)
        for (let j = 1; j <= 3; j++) {
          const u = a + (bay * j) / 4
          w.panel(u - 0.034, u + 0.034, 0.549, h.under - 0.375, -depth + 0.099, C.rail, 'metal')
        }
    }
    for (const d of [-0.415, -depth + 0.386]) {
      if (round) c.cylinder(w.p(x, d), 0.364, 0.209, h.under, 0xc5cbc8, 'metal', h.near ? 16 : 8, false)
      else w.box(x - 0.363, x + 0.363, 0.174, h.under, d - 0.331, d + 0.33, C.bone)
    }
    if (h.near) {
      w.box(
        x - 0.072,
        x + 0.072,
        h.under - 0.113,
        h.under - 0.016,
        -depth * 0.693,
        -depth * 0.324,
        0xdfd5bc,
        'lamp',
      )
      w.box(a + 0.665, b - 0.655, 0.213, 0.527, -depth + 0.576, -depth + 1.041, C.concrete)
      w.box(a + 0.594, b - 0.597, 0.529, 0.591, -depth + 0.52, -depth + 1.094, 0xaa7251)
    }
  }
  if (h.near) {
    const n = Math.max(1, Math.round(L / 1.437))
    for (let i = 1; i < n; i++) {
      const u = (i * L) / n
      w.box(u - 0.013, u + 0.013, 0.208, 0.218, -depth + 0.081, -0.019, 0x797973)
    }
  }
}
