/**
 * Guanghua Gate. Rebuilt west entrance re-opened on 2 September 2026.
 * The screen at the road, two gatehouses and the masonry arch sit at separate
 * locations on the centre axis. The bridge is owned by the site renderer.
 */
import { Craft, PALETTE as C, Wall, tone, v3 } from './craft.ts'
import type { V } from './craft.ts'
import { mix, rect, WEST_ARCH_Z as Z, WEST_SIDES } from './plan.ts'
import type { P } from './plan.ts'
import { entryDoors, seams } from './details.ts'

const STONE = 0xe1ddd1
const ASH = 0x93918c
const BLUE = 0x225879
const TURQUOISE = 0x387b75
const RED = 0xa73522
const RED_DARK = 0x733120
const GOLD = 0xd6ab62
const TILES = 0x465054
const TILE_CAP = 0x637075
const WHITE = 0xe0ddd2
const PI = Math.PI
const midTop = 6.84
const sideTop = 6.0

/** An actual open arch, including the barrel and voussoirs on both elevations. */
function barrel(c: Craft, m: number, r: number, spring: number, top: number) {
  const depth = 0.954,
    band = 0.46
  const n = c.detail ? 38 : 20
  const v = (t: number, radius: number, depth: number): V => [
    m + radius * Math.cos(t),
    spring + radius * Math.sin(t),
    Z + depth,
  ]
  for (let i = 0; i < n; i++) {
    const a = (i * PI) / n,
      b = ((i + 1) * PI) / n
    const xa = m + r * Math.cos(a),
      xb = m + r * Math.cos(b)
    for (const side of WEST_SIDES) {
      const z = depth * side,
        outward: V = [0, 0, side]
      c.face([v(a, r, z), v(b, r, z), [xb, top, Z + z], [xa, top, Z + z]], ASH, 'stone', outward)
      const q = z + 0.082 * side
      c.face(
        [v(a, r, q), v(a, r + band, q), v(b, r + band, q), v(b, r, q)],
        tone(STONE, 1 + (((i * 13) % 7) - 3) * 0.006),
        'stone',
        outward,
      )
      c.face(
        [v(a, r + band, z), v(b, r + band, z), v(b, r + band, q), v(a, r + band, q)],
        C.concrete,
        'stone',
        [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0],
      )
      if (c.detail && i % 2 === 1) {
        c.face(
          [
            v(a, r, q + 0.003 * side),
            v(a, r + band, q + 0.003 * side),
            v(a + 0.0044, r + band, q + 0.003 * side),
            v(a + 0.0044, r, q + 0.003 * side),
          ],
          0xada89f,
          'stone',
          outward,
        )
      }
    }
    const z = depth + 0.082
    c.face([v(a, r, -z), v(a, r, z), v(b, r, z), v(b, r, -z)], STONE, 'stone', [
      -Math.cos((a + b) / 2),
      -Math.sin((a + b) / 2),
      0,
    ])
    c.face(
      [
        [xa, top, Z - depth],
        [xb, top, Z - depth],
        [xb, top, Z + depth],
        [xa, top, Z + depth],
      ],
      ASH,
      'stone',
      [0, 1, 0],
    )
  }
  for (const side of WEST_SIDES) {
    c.box(m + side * (r + band / 2), Z, band + 0.034, 2.073, 0.0, spring, STONE)
    c.box(m + side * (r + band / 2), Z, band + 0.068, 2.089, 0.0, 0.43, 0xcdc8bd)
    if (c.detail) {
      for (let t = 0.46; t < spring; t += 0.49) {
        c.box(m + side * (r + band / 2), Z, band + 0.052, 2.083, t, t + 0.012, 0xb8b8b0)
      }
    }
  }
}
function ashlar(c: Craft, m: number, start: number, end: number, r: number, y0: number, y1: number) {
  // The central stones cross the vertical piers, leaving every opening clear.
  if (!c.detail) return
  for (let i = 0; i < 46; i++) {
    const y = 1.46 + i * 0.145
    if (y > y1 - 0.017) break
    const R = r + 0.45
    const x0 = y <= y0 ? R : Math.sqrt(Math.max(0, R * R - (y - y0) ** 2))
    const ranges =
      x0 < 0.02
        ? [[start, end]]
        : [
            [start, m - x0],
            [m + x0, end],
          ]
    for (const [l, h] of ranges) {
      if (h <= l) continue
      for (const sign of WEST_SIDES) {
        const face = new Wall(c, [sign > 0 ? l : h, Z + sign * 0.967], [sign > 0 ? h : l, Z + sign * 0.967])
        face.panel(0, face.length, y, y + 0.012, 0, 0x6d6d6a)
        for (let j = 0.13 + (i % 2) * 0.18; j < face.length - 0.05; j += 0.392) {
          face.panel(j, j + 0.01, y + 0.013, y + 0.145, 0, 0x73736f)
        }
      }
    }
  }
}
function pier(c: Craft, x: number, width: number, top: number) {
  const depth = 1.908
  c.box(x, Z, width, depth, -0.095, top, ASH)
  for (const [lo, hi, dx, dz, col] of [
    [0.015, 0.42, 0.04, 0.23, 0xbab9b1],
    [0.42, 1.245, -0.017, 0.17, STONE],
    [1.245, 1.333, 0.065, 0.284, 0xc1c1b9],
    [1.333, 1.472, 0.125, 0.327, STONE],
  ])
    c.box(x, Z, width + dx, 2.19 + dz, lo, hi, col)
  for (const s of WEST_SIDES) {
    const p: P = [x, Z + s * 0.994]
    c.cylinder(p, 0.247, 1.472, top + 0.164, RED, 'stone', c.detail ? 22 : 10)
    c.cylinder(p, 0.287, 1.472, 1.613, SCREEN, 'metal', 12)
    c.cylinder(p, 0.269, 1.616, 1.688, RED_DARK, 'metal', 12)
    c.box(...p, 0.642, 0.54, top - 0.125, top + 0.11, RED_DARK)
    if (c.detail) {
      c.box(x, Z + s * 1.251, 0.085, 0.024, 1.712, top - 0.133, 0xc6492b, 'stone')
      c.box(x, Z + s * 1.194, width - 0.159, 0.025, 0.532, 1.165, 0xdad8d0)
      for (const side of WEST_SIDES) {
        c.beam(
          [x + side * 0.16, top - 0.63, Z + s * 1.108],
          [x + side * 0.823, top - 0.03, Z + s * 1.108],
          0.111,
          0.12,
          RED,
        )
        c.beam(
          [x + side * 0.184, top - 0.427, Z + s * 1.152],
          [x + side * 0.64, top - 0.039, Z + s * 1.152],
          0.05,
          0.056,
          GOLD,
        )
      }
    }
  }
}
const SCREEN = 0x353d3f

function eave(
  c: Craft,
  x0: number,
  z0: number,
  half: number,
  depth: number,
  y: number,
  rise: number,
  finials = true,
) {
  const n = c.detail ? (finials ? 24 : 10) : 8
  const m = c.detail ? (finials ? 5 : 3) : 2
  const pitch = Math.min(half * 0.41, depth * 0.77)
  const flute = (s: number, u: number, v: number, lift = 0): V => {
    const w = half - pitch * v
    const corner = Math.abs(u) ** 4 * 0.235 * (1 - v) ** 2
    // Gentle concavity between the eave and straight ridge, upturned corners.
    return [x0 + u * w, y + rise * (0.12 * v + 0.88 * v ** 1.72) + corner + lift, z0 + s * depth * (1 - v)]
  }
  const ridgeY = y + rise
  for (const s of WEST_SIDES) {
    for (let i = 0; i < n; ++i) {
      const a = (i * 2) / n - 1,
        b = ((i + 1) * 2) / n - 1
      for (let j = 0; j < m; j++) {
        const lo = j / m,
          hi = (j + 1) / m
        const f = [flute(s, a, lo), flute(s, b, lo), flute(s, b, hi), flute(s, a, hi)]
        c.face(f, tone(TILES, 0.96 + ((i * 7) % 5) * 0.022), 'metal', [0, 1, 0])
        if (j < m - 1 || finials) {
          c.face(
            [
              flute(s, a, lo, -0.114),
              flute(s, b, lo, -0.114),
              flute(s, b, hi, -0.114),
              flute(s, a, hi, -0.114),
            ],
            RED_DARK,
            'stone',
            [0, -1, 0],
          )
        }
      }
      const a0 = flute(s, a, 0, -0.115),
        b0 = flute(s, b, 0, -0.115)
      c.face([a0, b0, flute(s, b, 0), flute(s, a, 0)], TILE_CAP, 'metal', [0, 0, s])
      c.face(
        [
          flute(s, a, 0.038, -0.2),
          flute(s, b, 0.038, -0.2),
          flute(s, b, 0.038, -0.113),
          flute(s, a, 0.038, -0.113),
        ],
        RED_DARK,
        'stone',
        [0, 0, s],
      )
    }
    if (c.detail) {
      const rows = Math.max(6, Math.round((half * 2) / 0.183))
      for (let i = 0; i <= rows; i++) {
        const a = (2 * i) / rows - 1
        const toneA = i === 0 || i === rows ? 0x6f7371 : TILE_CAP
        for (let j = 0; j < m; j++) {
          const start = flute(s, a, j / m, 0.02),
            end = flute(s, a, (j + 1) / m, 0.02)
          // Folded ridge on the top of each tile course.
          const w = i === 0 || i === rows ? 0.11 : 0.043
          for (const side of WEST_SIDES) {
            c.face(
              [
                start,
                end,
                [end[0] + w * side, end[1] - 0.034, end[2]],
                [start[0] + w * side, start[1] - 0.034, start[2]],
              ],
              toneA,
              'metal',
              [0, 1, 0],
            )
          }
        }
        const p = flute(s, a, 0)
        c.box(p[0], p[2], 0.119, 0.077, p[1] - 0.087, p[1] + 0.035, toneA, 'metal')
      }
    }
  }
  for (const side of WEST_SIDES) {
    for (let i = 0; i < m; ++i) {
      const a = i / m,
        b = (i + 1) / m
      const A = flute(-1, side, a),
        B = flute(1, side, a)
      const D = flute(-1, side, b),
        E = flute(1, side, b)
      const outward: V = [side, 0.6, 0]
      const hipFace = i === m - 1 ? [A, B, D] : [A, B, E, D]
      c.face(hipFace, TILES, 'metal', outward)
      c.face(
        hipFace.map(([x, y, z]): V => [x - side * 0.018, y - 0.088, z]),
        RED_DARK,
        'stone',
        [-side, -0.6, 0],
      )
      c.beam(A, D, 0.105, 0.11, TILE_CAP)
      c.beam(B, E, 0.105, 0.11, TILE_CAP)
    }
    c.box(x0 + side * (half - 0.016), z0, 0.104, depth * 2, y + 0.103, y + 0.239, C.strip, 'metal')
    if (finials) {
      const root = x0 + side * (half - pitch - 0.033)
      const crown: V[] = [
        [root - side * 0.2, ridgeY + 0.096, z0],
        [root + side * 0.006, ridgeY + 0.235, z0],
        [root + side * 0.128, ridgeY + 0.475, z0],
        [root + side * 0.076, ridgeY + 0.633, z0],
        [root - side * 0.054, ridgeY + 0.652, z0],
        [root - side * 0.091, ridgeY + 0.569, z0],
      ]
      for (let i = 1; i < crown.length; ++i)
        c.beam(crown[i - 1], crown[i], 0.221 - i * 0.014, 0.252 - i * 0.031, TILES, 'metal', true)
      c.box(root - 0.12 * side, z0, 0.121, 0.22, ridgeY + 0.16, ridgeY + 0.49, TILES, 'metal')
      if (c.detail) {
        for (const end of WEST_SIDES)
          for (let i = 1; i < 5; ++i) {
            const t = 0.071 + 0.084 * i
            const p = flute(end, side, t, 0.043)
            c.beam(
              p,
              [p[0] + side * 0.04, p[1] + 0.135, p[2] + end * 0.041],
              0.089,
              0.079,
              TILES,
              'metal',
              true,
            )
          }
      }
    }
  }
  c.box(x0, z0, (half - pitch) * 2 + 0.255, 0.193, ridgeY - 0.03, ridgeY + 0.157, TILES, 'metal')
  c.box(x0, z0, (half - pitch) * 2 + 0.238, 0.124, ridgeY + 0.152, ridgeY + 0.226, TILE_CAP, 'metal')
}

function bracketSet(c: Craft, x: number, base: number, width: number, primary: boolean) {
  const h = primary ? 0.57 : 0.51
  for (const s of WEST_SIDES) {
    const n = Math.round(width / 0.76)
    c.box(x, Z + 0.925 * s, width + 0.2, 0.22, base, base + 0.17, RED_DARK)
    c.box(x, Z + 1.291 * s, width + 0.38, 0.28, base + h - 0.073, base + h + 0.125, RED_DARK)
    if (!c.detail) continue
    for (let i = 0; i < n; ++i) {
      const u = x - width * 0.5 + (width * (i + 0.5)) / n
      for (let j = 0; j < 3; j++) {
        const y = base + (h * j) / 3
        const d = 0.39 + j * 0.24
        c.box(u, Z + (0.85 + j * 0.14) * s, 0.202, d, y, y + h / 3 + 0.018, 0x773621)
        c.box(
          u,
          Z + (1.012 + j * 0.194) * s,
          0.289 + j * 0.15,
          0.202,
          y + h / 3 - 0.083,
          y + h / 3 - 0.002,
          j === 2 ? 0x9a4a2a : 0x7d3821,
        )
      }
      for (const sign of WEST_SIDES)
        c.beam(
          [u, base + 0.11, Z + s * 1.032],
          [u + sign * 0.304, base + h, Z + 1.49 * s],
          0.123,
          0.121,
          RED_DARK,
        )
    }
  }
}

function diamond(w: Wall, x: number, y: number, r: number, z: number, col: number) {
  const q = (u: number, h: number): V => v3(w.p(u, z), h)
  w.c.face([q(x - r, y), q(x, y - r), q(x + r, y), q(x, y + r)], col, 'stone')
}
function motif(w: Wall, x: number, y: number, r: number, z: number, col: number) {
  const c = w.c
  const center = v3(w.p(x, z), y)
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8,
      b = ((j + 1) * PI) / 8
    const r1 = j % 2 === 0 ? r : 0.68 * r,
      r2 = j % 2 === 0 ? 0.68 * r : r
    const p = v3(w.p(x + Math.cos(a) * r1, z), y + Math.sin(a) * r1)
    const q = v3(w.p(x + Math.cos(b) * r2, z), y + Math.sin(b) * r2)
    c.face([center, p, q], col, 'stone')
  }
  diamond(w, x, y, 0.43 * r, z + 0.002, RED)
  diamond(w, x, y, 0.21 * r, z + 0.004, GOLD)
}
function frieze(c: Craft, x: number, width: number, lo: number, h: number, central: boolean) {
  c.box(x, Z, width, 2.17, lo, lo + h, BLUE, 'stone')
  c.box(x, Z, width + 0.095, 2.35, lo, lo + 0.063, 0x2e6a8d)
  c.box(x, Z, width + 0.055, 2.29, lo + h - 0.059, lo + h, WHITE)
  for (const s of WEST_SIDES) {
    const a: P = [x - (s * width) / 2, Z + s * 1.093]
    const b: P = [x + (s * width) / 2, Z + s * 1.093]
    const w = new Wall(c, a, b)
    const y = lo + h * 0.5
    w.panel(0.05, width - 0.05, lo + 0.09, lo + h - 0.09, 0.022, WHITE)
    w.panel(0.09, width - 0.09, lo + 0.119, lo + h - 0.119, 0.028, TURQUOISE)
    w.panel(width * 0.156, width * 0.844, lo + 0.163, lo + h - 0.163, 0.036, 0x244675)
    const n = central ? 7 : 6
    if (c.detail) {
      for (let i = 0; i < n; ++i) {
        const u = width * (0.217 + (i * 0.565) / (n - 1))
        motif(w, u, y, h * 0.244, 0.049, i % 2 ? 0xcdcfbe : GOLD)
        if (i < n - 1) diamond(w, u + (width * 0.2825) / (n - 1), y, 0.075, 0.052, 0xadd3d4)
      }
      for (const d of [0.112, 0.888]) {
        for (let j = 0; j < 3; j++) diamond(w, width * d + (j - 1) * 0.125, y, 0.091, 0.05, GOLD)
      }
    }
    for (const u of [0.27, width - 0.27]) {
      w.trim(u - 0.242, u + 0.242, lo - 0.22, lo + h, 0.022, 0.112, RED_DARK)
      w.panel(u - 0.209, u + 0.209, lo - 0.155, lo + h - 0.055, 0.119, 0x245887)
      if (c.detail) {
        motif(w, u, lo + h * 0.63, 0.228, 0.131, WHITE)
        motif(w, u, lo + h * 0.045, 0.21, 0.131, WHITE)
      }
    }
  }
}

function tower(c: Craft, x: number, primary: boolean) {
  const y = primary ? midTop : sideTop
  const b = primary ? 6.96 : 6.99
  const body = primary ? 4.71 : 4.24
  const h = primary ? 0.85 : 0.81
  frieze(c, x, b, y, h, primary)
  const lo = y + h
  const hi = lo + (primary ? 1.39 : 1.16)
  const soffit = hi + 0.7
  c.box(x, Z, body, 1.759, lo, hi, RED)
  for (const s of WEST_SIDES) {
    const a: P = [x - (s * body) / 2, Z + 0.886 * s],
      b0: P = [x + (s * body) / 2, Z + 0.886 * s]
    const wall = new Wall(c, a, b0)
    for (const u of [0.1, body - 0.1]) wall.trim(u - 0.123, u + 0.123, lo, hi, 0.024, 0.075, TURQUOISE)
    wall.panel(0.061, body - 0.061, hi - 0.38, hi - 0.025, 0.114, WHITE)
    wall.panel(0.088, body - 0.088, hi - 0.35, hi - 0.054, 0.129, TURQUOISE)
    wall.panel(0.4, body - 0.4, hi - 0.316, hi - 0.089, 0.144, BLUE)
    diamond(wall, body / 2, hi - 0.208, 0.146, 0.154, GOLD)
    if (primary) {
      wall.panel(0.186, body - 0.186, lo + 0.019, hi - 0.405, 0.053, 0xb73e27)
      wall.label(
        0.734,
        body - 0.734,
        lo + 0.075,
        hi - 0.473,
        0.111,
        s > 0 ? '知行合一' : '格致诚正',
        0xf0ce83,
        true,
        true,
      )
    } else {
      const low = lo + 0.079,
        high = hi - 0.425,
        mid = (low + high) / 2
      wall.panel(0.167, body - 0.167, low, high, 0.054, BLUE)
      for (const i of [0, 1, 2, 3, 4]) {
        const u = body / 2 + (i - 2) * 0.724
        if (i === 0 || i === 4) {
          for (const sign of WEST_SIDES)
            c.beam(
              v3(wall.p(u - 0.31, 0.091), mid - sign * 0.265),
              v3(wall.p(u + 0.31, 0.091), mid + sign * 0.265),
              0.055,
              0.063,
              WHITE,
            )
        } else if (c.detail) motif(wall, u, mid, 0.36, 0.109, i === 2 ? 0xa7bba9 : GOLD)
        else diamond(wall, u, mid, 0.25, 0.117, GOLD)
      }
    }
  }
  // Small overhangs flank each plaque. Clearances are separate from the doors.
  for (const sign of WEST_SIDES) {
    const q = x + sign * (body / 2 + 0.501)
    c.box(q, Z, 1.15, 1.609, lo, lo + 0.312, RED_DARK)
    eave(c, q, Z, 0.733, 1.175, lo + 0.299, 0.344, false)
  }
  bracketSet(c, x, hi, body + 0.21, primary)
  c.box(x, Z, body, 1.91, hi, soffit - 0.13, RED_DARK)
  eave(c, x, Z, primary ? 3.77 : 3.38, 1.866, soffit, primary ? 0.85 : 0.765)
}

function lantern(c: Craft, x: number, side: number) {
  const z = Z + side * 1.455
  c.box(x, Z + 0.97 * side, 0.132, 0.126, 3.095, 3.591, SCREEN, 'metal')
  c.beam([x, 3.184, Z + side], [x, 3.313, z], 0.057, 0.054, SCREEN)
  c.box(x, z, 0.237, 0.219, 3.3, 3.687, 0xe0d3a9, 'lamp')
  c.box(x, z, 0.313, 0.301, 3.25, 3.31, SCREEN, 'metal')
  c.box(x, z, 0.391, 0.377, 3.68, 3.746, SCREEN, 'metal')
  c.box(x, z, 0.261, 0.245, 3.73, 3.807, SCREEN, 'metal')
  for (const a of WEST_SIDES)
    for (const b of WEST_SIDES)
      c.box(x + 0.113 * a, z + b * 0.102, 0.023, 0.023, 3.305, 3.688, SCREEN, 'metal', 0, false)
}

function arch(c: Craft) {
  barrel(c, 0, 2.3, 2.53, midTop)
  ashlar(c, 0, -3.225, 3.225, 2.3, 2.53, midTop)
  for (const sign of WEST_SIDES) {
    barrel(c, 6.05 * sign, 1.9, 2.08, sideTop)
    ashlar(c, 6.05 * sign, sign > 0 ? 3.225 : -9.6, sign > 0 ? 9.6 : -3.225, 1.9, 2.08, sideTop)
    pier(c, sign * 3.225, 1.85, midTop)
    pier(c, sign * 8.775, 1.65, sideTop)
    if (c.detail) for (const s of WEST_SIDES) lantern(c, sign * 2.919, s)
    tower(c, 6.05 * sign, false)
  }
  tower(c, 0, true)
}

/** The kiosk's shallow hipped roof has a lifted rectangular lantern. */
function hip(c: Craft, at: P, w: number, d: number, y: number) {
  const outer = rect(at[0] - w / 2, at[1] - d / 2, at[0] + w / 2, at[1] + d / 2)
  const inner = rect(at[0] - 1.22, at[1] - 0.78, at[0] + 1.22, at[1] + 0.78)
  const h = y + 1.18
  c.box(...at, w, d, y - 0.297, y + 0.011, TILES, 'metal')
  for (let i = 0; i < 4; ++i) {
    const j = (i + 1) % 4
    c.face(
      [v3(outer[i], y), v3(outer[j], y), v3(inner[j], h), v3(inner[i], h)],
      0x657079,
      'metal',
      [0, 1, 0],
    )
    c.beam(v3(outer[i], y + 0.032), v3(inner[i], h + 0.032), 0.139, 0.118, 0x999b95)
    if (c.detail) {
      for (let k = 1; k < 21; ++k) {
        const a = mix(outer[i], outer[j], k / 21),
          b = mix(inner[i], inner[j], k / 21)
        c.beam(v3(a, y + 0.048), v3(b, h + 0.036), 0.032, 0.026, 0x7d8689)
      }
    }
  }
  c.box(...at, 2.4, 1.56, h - 0.036, h + 0.245, C.strip, 'metal')
  c.box(...at, 2.82, 1.89, h + 0.245, h + 0.361, C.roof, 'metal')
}

function lodge(c: Craft, sign: number) {
  const x = sign * 22.5
  c.box(x, 0, 8, 6.4, -0.086, 0.68, 0xc1b6a5)
  c.box(x, 0, 7.86, 6.29, 0.68, 3.881, 0x8f6453)
  c.box(x, 0, 8.07, 6.49, 3.881, 4.107, STONE)
  c.edge(rect(x - 3.95, -3.15, x + 3.95, 3.15), (a, b, i) => {
    const w = new Wall(c, a, b),
      L = w.length,
      u = L / 2
    // Corner stone courses and terracotta jambs.
    for (const end of [0.329, L - 0.329]) {
      w.trim(end - 0.328, end + 0.328, 0.56, 3.89, 0, 0.094, 0xc4b6a5, 'stone')
      if (c.detail)
        for (let j = 0; j < 7; ++j)
          w.panel(end - 0.31, end + 0.31, 0.9 + 0.41 * j, 0.927 + 0.41 * j, 0.103, 0x8e8176)
    }
    if (i % 2 === 1) {
      for (const offset of [-1.21, 0, 1.21]) {
        w.trim(u + offset - 0.48, u + offset + 0.48, 0.82, 3.15, 0.007, 0.042, 0x546b72, 'glass')
        w.panel(u + offset - 0.48, u + offset + 0.48, 2.58, 2.65, 0.068, C.strip, 'metal')
        w.trim(u + offset - 0.51, u + offset + 0.51, 0.77, 0.88, 0, 0.18, STONE, 'stone')
      }
    } else {
      const y0 = i === 2 ? 0.137 : 0.73
      const r = 0.973,
        h = 2.26
      w.panel(u - r, u + r, y0, h, 0.079, C.glass, 'glass', 0.8, 1.06)
      for (const axis of WEST_SIDES)
        w.trim(u + axis * r - 0.08, u + axis * r + 0.08, y0, h, 0, 0.169, STONE, 'stone')
      for (let k = 0; k < 12; ++k) {
        const A = (PI * k) / 12,
          B = (PI * (k + 1)) / 12
        const pos = (t: number, s: number, depth: number) =>
          v3(w.p(u + s * Math.cos(t), depth), h + s * Math.sin(t))
        c.face([v3(w.p(u, 0.08), h), pos(A, r, 0.08), pos(B, r, 0.08)], C.glass, 'glass')
        c.face(
          [pos(A, r - 0.08, 0.17), pos(A, r + 0.08, 0.17), pos(B, r + 0.08, 0.17), pos(B, r - 0.08, 0.17)],
          STONE,
          'stone',
        )
      }
      for (let i = -1; i <= 1; i++) {
        const a = u + i * 0.523
        w.trim(a - 0.023, a + 0.023, y0, h + Math.sqrt(r * r - (a - u) ** 2) - 0.034, 0.08, 0.123, C.strip)
      }
      w.trim(u - r, u + r, h - 0.057, h + 0.057, 0.067, 0.15, C.strip)
      if (i === 2) entryDoors(w, u, 1.64, 0.11, 2.09, 0.12, 2, C.rail)
    }
    if (c.detail) seams(w, 0.67, 3.85, 0.016, 0x745143, 0.502, 0.17, 0.008)
  })
  hip(c, [x, 0], 8.77, 7.12, 4.36)
}

function tablet(c: Craft) {
  c.box(0, 0.012, 14, 0.982, -0.09, 2.087, 0xd5c7b2)
  const wall = new Wall(c, [-7, 0.511], [7, 0.511])
  seams(wall, 0.054, 2.055, 0.008, 0xbfb19d, 1.35, 0.73, 0.012)
  wall.label(3.041, 10.959, 0.87, 2.021, 0.089, '华东师范大学', 0x9b7146, true, true)
  wall.trim(4.15, 9.85, 0.558, 0.68, 0.006, 0.22, 0xb0a18c, 'stone')
  if (c.detail) {
    for (let i = 0; i < 36; ++i) {
      const x = 4.31 + i * 0.155
      wall.panel(x, x + 0.064, 0.53, 0.572, 0.203, 0x5f635e, 'metal')
    }
  }
  // Shallow elliptical basin seen from Lianhua South Road.
  const n = c.detail ? 38 : 16
  const arc = (t: number, k: number): P => [4.79 * k * Math.cos(t), 0.51 + 1.096 * k * Math.sin(t)]
  for (let i = 0; i < n; ++i) {
    const a = arc((i * PI) / n, 1),
      b = arc(((i + 1) * PI) / n, 1)
    c.line(a, b, 0.044, 0.309, 0.166, STONE, 'stone')
    c.face([v3(a, 0.241), v3(b, 0.241), [0, 0.241, 0.513]], 0x687771, 'metal', [0, 1, 0])
  }
}

export function buildWestgate(c: Craft) {
  tablet(c)
  arch(c)
  for (const s of WEST_SIDES) lodge(c, s)
}
