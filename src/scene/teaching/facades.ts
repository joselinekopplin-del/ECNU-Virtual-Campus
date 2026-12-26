/** Modular classroom windows, projecting stair cores and utility roofs. */
import { Building, C, Wall, circle, dir, plus, tone, v3, vent } from './studio.ts'
import type { Ring } from './studio.ts'
import { handrail, plantRoom, roofCoping } from '../landmarks/details.ts'

type Pattern = 'ivory' | 'brick' | 'ribbon' | 'studios' | 'library'
interface Band {
  count?: number
  shade?: boolean
  projecting?: boolean
  compact?: boolean
  base?: number
  floors?: number
}

/** Every long bay consists of a dark mullion wall, operable lights and a sill.
 * The warm tile facade remains exposed between the red horizontal strips. */
export function classrooms(h: Building, w: Wall, pattern: Pattern, options: Band = {}) {
  const near = h.near,
    L = w.length
  const ivory = pattern === 'ivory' || pattern === 'library'
  const broad = pattern === 'ribbon' || ivory
  const n = options.count ?? Math.max(1, Math.round(L / (broad ? 7.35 : 6.584)))
  const DX = L / n
  const start = options.base ?? h.under
  const floors = options.floors ?? 3
  const pitch = options.compact ? 3.013 : h.pitch
  const top = start + floors * pitch
  const offset = options.projecting ? 0.483 : 0.059
  if (near && offset > 0.11) {
    w.trim(0, L, start, top, 0.016, offset - 0.043, C.stone, 'metal')
  }
  if (ivory) w.panel(0, L, start - 0.035, top + 0.043, offset, C.pale, 'stone', 0.89, 1)
  for (let f = 0; f < floors; f++) {
    const y = start + f * pitch
    const sill = pattern === 'ribbon' ? 0.573 : ivory ? 0.704 : pattern === 'brick' ? 1.036 : 0.881
    const low = y + sill
    const height = ivory ? 2.421 : pattern === 'ribbon' ? 2.5 : pattern === 'studios' ? 1.962 : 1.702
    const high = Math.min(y + pitch - 0.169, low + height)
    const rate = (f + h.id) % 4
    if (ivory || pattern === 'ribbon') {
      w.panel(0, L, low - 0.066, high + 0.068, offset + 0.018, C.frame, 'metal')
      w.trim(0, L, low - 0.164, low - 0.053, offset - 0.024, offset + 0.149, 0xb2b8b5)
      if (near) w.panel(0, L, high + 0.067, high + 0.143, offset + 0.018, 0xa3acae, 'metal')
    }
    for (let i = 0; i < n; ++i) {
      const joint = broad ? 0.115 : pattern === 'studios' ? 0.584 : 0.178
      const a = i * DX + joint * 0.5,
        b = (i + 1) * DX - joint * 0.5
      const variation = (i * 71 + f * 29 + 17 * h.id) % 19
      const tint = tone(ivory ? 0x5d767c : 0x586b73, 0.904 + 0.013 * variation)
      if (!broad) w.panel(a - 0.074, b + 0.074, low - 0.066, high + 0.066, offset, C.shadow, 'metal')
      const panes = near ? (DX > 5.93 ? 6 : 4) : 2
      for (let k = 0; k < panes; k++) {
        const l = a + ((b - a) * k) / panes,
          r = a + ((b - a) * (k + 1)) / panes
        const op = variation + k * 5 + f
        const darkShade = op % 9 === 1 || op % 9 === 3
        const color = darkShade ? tone(tint, 0.721) : tone(tint, 0.95 + (op % 6) * 0.021)
        const glint = near && ivory && k % 2 === 1 ? 1.133 : 1.062
        w.panel(
          l + 0.028,
          r - 0.028,
          low,
          high,
          offset + 0.039,
          color,
          op % 7 >= 2 ? 'glass' : 'metal',
          0.722,
          glint,
        )
        if (near) {
          w.panel(l - 0.013, l + 0.029, low - 0.03, high + 0.049, offset + 0.066, C.frame, 'metal')
          if (pattern === 'library' || (ivory && op % 4 === 0)) {
            w.panel(
              l + 0.064,
              r - 0.042,
              low + height * 0.692,
              high - 0.032,
              offset + 0.063,
              darkShade ? 0x45575b : 0x849294,
              'metal',
            )
          }
          if (op % 11 === 1) {
            const mid = low + (high - low) * 0.44
            w.panel(
              l + 0.067,
              r - 0.071,
              mid,
              high - 0.038,
              offset + 0.061,
              tone(tint, 1.298),
              'metal',
              0.87,
              1.03,
            )
          }
          if (op % 19 === 3 && DX > 5.12) {
            // A projected top-hinged opening catches the sky differently.
            const y0 = low + (high - low) * 0.657
            const q = (u: number, d: number, y: number) => v3(w.p(u, offset + d), y)
            h.c.face(
              [
                q(l + 0.046, 0.183, y0),
                q(r - 0.043, 0.183, y0),
                q(r - 0.043, 0.069, high - 0.026),
                q(l + 0.046, 0.069, high - 0.026),
              ],
              0x8c9c9f,
              'metal',
              v3(w.n, 0),
            )
            w.panel(l + 0.043, r - 0.041, y0 - 0.043, y0 + 0.012, offset + 0.184, C.frame, 'metal')
          }
        }
      }
      if (near) {
        const bar = low + (high - low) * (0.72 + 0.022 * rate)
        w.panel(a, b, bar - 0.03, bar + 0.032, offset + 0.078, C.frame, 'metal')
        w.panel(a, b, low + 0.043, low + 0.096, offset + 0.079, 0x718286, 'metal')
        if (ivory && i % 3 !== 2) {
          const x = a + (b - a) * 0.966
          w.panel(x - 0.051, x + 0.051, low - 0.09, high + 0.086, offset + 0.119, C.pale, 'metal')
        }
        if (!broad)
          w.trim(a - 0.084, b + 0.087, low - 0.096, low - 0.011, offset - 0.013, offset + 0.131, C.metal)
      } else {
        w.panel(a, b, high - 0.413, high - 0.359, offset + 0.078, C.frame, 'metal')
      }
    }
    if (options.shade || pattern === 'library') {
      w.trim(
        -0.079,
        L + 0.079,
        high + 0.089,
        high + 0.221,
        offset - 0.026,
        offset + 0.557,
        C.paper,
        'stone',
      )
      if (near) w.trim(0, L, high + 0.058, high + 0.112, offset + 0.012, offset + 0.471, 0x979b96)
    }
    if (ivory && near) {
      w.panel(0, L, y + 0.147, y + 0.169, offset + 0.043, 0xb1b3ae)
      w.panel(0, L, y + 0.389, y + 0.408, offset + 0.042, 0xc2c4bd)
      for (let j = 1; j < n * 3; j++) {
        const u = (L * j) / (n * 3)
        w.panel(u, u + 0.016, y - 0.127, low - 0.106, offset + 0.049, 0xb1b4af)
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = i * DX
    if (ivory) {
      w.trim(x - 0.058, x + 0.058, start - 0.039, top + 0.071, offset - 0.004, offset + 0.159, 0xd6d9d4)
      if (near)
        for (let j = 1; j < 5; j++) {
          const u = x + j * 0.079 - 0.159
          w.panel(u, u + 0.014, start, top + 0.014, offset + 0.172, 0x879696, 'metal')
        }
    }
  }
}

/** Floor-level recessed window rows under classrooms. */
export function plinth(
  h: Building,
  w: Wall,
  mode: 'light' | 'brick' | 'slots' | 'glass' = 'brick',
  count?: number,
) {
  const L = w.length
  if (L < 1.2) return
  const n = count ?? Math.max(1, Math.round(L / (mode === 'light' ? 4.89 : 5.971)))
  const dx = L / n
  if (mode === 'light') w.panel(0, L, 0.493, h.under, 0.044, 0xdbdcd7, 'stone', 0.75, 1)
  if (mode === 'glass') w.panel(0, L, h.floor, h.under, 0.047, 0x485157, 'metal')
  for (let j = 0; j < n; j++) {
    const gap = mode === 'slots' ? dx * 0.224 : mode === 'glass' ? 0.194 : 0.463
    const a = j * dx + gap,
      b = (j + 1) * dx - gap
    if (b - a < 0.159) continue
    const y = mode === 'slots' ? h.floor + 1.533 : mode === 'glass' ? h.floor : h.floor + 0.772
    const height = mode === 'slots' ? 0.691 : mode === 'glass' ? h.under - y - 0.24 : 1.847
    w.panel(a - 0.076, b + 0.076, y - 0.076, y + height + 0.08, 0.071, C.shadow, 'metal')
    w.panel(
      a,
      b,
      y,
      y + height,
      0.092,
      tone(C.glass, 0.85 + (j % 4) * 0.057),
      j % 3 ? 'glass' : 'metal',
      0.626,
      1.09,
    )
    const k = Math.max(1, Math.round((b - a) / 1.098))
    if (h.near) {
      for (let i = 1; i < k; i++) {
        const x = a + ((b - a) * i) / k
        w.panel(x - 0.025, x + 0.025, y, y + height, 0.119, C.frame, 'metal')
      }
      if (mode !== 'slots')
        w.panel(a, b, y + height * 0.697, y + height * 0.697 + 0.065, 0.124, C.frame, 'metal')
      w.trim(a - 0.102, b + 0.101, y - 0.145, y - 0.069, 0.059, 0.218, 0xb1b2ae)
    }
  }
}
export function stairSlots(h: Building, w: Wall, strips = true) {
  const L = w.length
  if (L < 1.12) return
  for (let i = 0; i < 3; i++) {
    const y = h.under + h.pitch * i + 1.21
    if (strips) {
      const a = L * 0.117,
        b = L * 0.873
      w.panel(a - 0.052, b + 0.053, y - 0.062, y + 0.79, 0.047, C.frame, 'metal')
      w.panel(a, b, y, y + 0.726, 0.069, 0x697d82, 'glass', 0.677, 1.112)
      const n = Math.max(2, Math.round((b - a) / 1.063))
      if (h.near)
        for (let j = 1; j < n; j++) {
          const x = a + (j * (b - a)) / n
          w.panel(x - 0.029, x + 0.029, y, y + 0.726, 0.088, C.frame, 'metal')
        }
    } else {
      const count = Math.max(2, Math.round(L / 2.305))
      for (let j = 0; j < count; j++) {
        const x = (L * (j + 0.5)) / count
        w.panel(x - 0.423, x + 0.423, y - 0.588, y + 1.168, 0.044, C.shadow, 'metal')
        w.panel(x - 0.361, x + 0.361, y - 0.541, y + 1.11, 0.068, 0x556e77, 'glass', 0.64, 1.055)
      }
    }
  }
}

/** An expressed glazed half-turn staircase on a recessed wall. */
export function roundCore(h: Building, w: Wall, rad: number) {
  const c = h.c,
    r = rad,
    L = w.length,
    top = h.H - 0.041
  // Centre is recessed into the surveyed stair return to keep the landing clear.
  const center = w.p(L * 0.499, -0.86)
  const n = h.near ? 26 : 14
  const shell = circle(center, r, n)
  c.solid(shell, 0.11, top - 0.166, 0x5a777f, 'metal', 0xb7b8ad)
  c.edge(shell, (a, b, i) => {
    const face = new Wall(c, a, b)
    const outward = face.n[0] * w.n[0] + face.n[1] * w.n[1]
    if (outward < -0.111) return
    for (let k = 0; k < 8; k++) {
      const y0 = h.floor + ((top - h.floor) * k) / 8
      const y1 = h.floor + ((top - h.floor) * (k + 1)) / 8
      face.panel(
        0,
        face.length,
        y0,
        y1 - 0.215,
        0.042,
        tone(0x638390, 0.91 + ((i + 2 * k) % 5) * 0.043),
        (i + k) % 4 ? 'glass' : 'metal',
        0.79,
        1.121,
      )
    }
    face.panel(-0.034, 0.034, h.floor, top - 0.094, 0.074, C.frame, 'metal')
    if (h.near) face.panel(0.027, 0.062, h.floor, top - 0.16, 0.081, 0x7e8c8e, 'metal')
  })
  for (let i = 0; i <= 8; i++) {
    const y = h.floor + ((top - h.floor) * i) / 8
    if (h.near) c.cylinder(center, r + 0.145, y - 0.262, y + 0.025, C.pale, 'metal', n, false)
    else c.walls(circle(center, r + 0.091, n), y - 0.263, y + 0.039, C.paper, 'metal')
  }
  c.cylinder(center, r + 0.237, top - 0.109, top + 0.028, C.pale, 'metal', n)
  c.cylinder(center, r + 0.082, -0.055, h.floor, 0x958575, 'stone', n, false)
}

export function roofPlant(
  h: Building,
  w: Wall,
  center: number,
  depth: number,
  width: number,
  d: number,
  roomH: number,
) {
  const pos = w.p(center, -depth)
  plantRoom(h.c, pos, width, d, h.H - 0.547, roomH, w.angle, h.terracotta)
}

export function roofBank(h: Building, w: Wall, x: number, v: number, count: number, step = 2.48) {
  const y = h.H - 0.55,
    c = h.c
  const first = w.p(x, -v),
    last = w.p(x + (count - 1) * step, -v)
  c.line(plus(first, w.d, -1.136), plus(last, w.d, 1.136), y - 0.009, y + 0.132, 2.255, 0xadada4, 'stone')
  for (let i = 0; i < count; i++) {
    const p = w.p(x + i * step, -v)
    const height = 0.838 + (i % 2) * 0.072
    vent(c, p, y + 0.124, 1.783, 1.661, height, w.angle, 0xb7c1c1)
    if (h.near) {
      c.cylinder(p, 0.553, y + height + 0.154, y + height + 0.226, 0x687679, 'metal', 12)
      for (let j = 0; j < 3; j++) {
        const axis = dir(w.angle + (j * Math.PI) / 3)
        c.line(
          plus(p, axis, -0.447),
          plus(p, axis, 0.447),
          y + height + 0.226,
          y + height + 0.246,
          0.021,
          C.duct,
          'metal',
          false,
        )
      }
    }
  }
}
export function roofLines(h: Building, w: Wall, a: number, b: number, d: number, decks = 2) {
  const y = h.H - 0.539,
    c = h.c
  for (let k = 0; k < decks; k++) {
    const depth = d + k * 3.571
    const p = w.p(a, -depth),
      q = w.p(b, -depth)
    c.line(p, q, y, y + 0.052, 0.168, 0x999a93, 'stone')
    if (h.near) {
      const m = Math.max(2, Math.round((b - a) / 5.12))
      for (let j = 0; j <= m; j++) {
        const u = a + ((b - a) * j) / m
        c.line(w.p(u, -depth + 1.79), w.p(u, -depth - 1.78), y, y + 0.015, 0.047, 0x9b9e99, 'stone')
      }
    }
  }
}
export function roofLight(h: Building, w: Wall, a: number, b: number, depth: number, width: number) {
  const y = h.H - 0.546
  w.box(a, b, y, y + 0.369, -depth - width, -depth, 0x888e8c, 'metal')
  w.box(
    a + 0.131,
    b - 0.131,
    y + 0.371,
    y + 0.417,
    -depth - width + 0.141,
    -depth - 0.149,
    0x829597,
    'metal',
  )
  const n = Math.max(2, Math.round((b - a) / 1.603))
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n
    w.box(x - 0.039, x + 0.039, y + 0.401, y + 0.487, -depth - width, -depth, C.coping, 'metal')
  }
}

export function terrace(h: Building, w: Wall, a: number, b: number, y: number, depth: number) {
  const c = h.c
  w.box(a, b, y - 0.232, y, -depth, 0.047, C.stone)
  const start = w.p(a),
    end = w.p(b)
  handrail(c, start, end, y, y, 0.915, 2.13, C.rail, 3)
  if (h.near) {
    const r = [w.p(a, -depth), w.p(b, -depth), w.p(b, 0.027), w.p(a, 0.027)] as Ring
    roofCoping(c, r, y, 0.122, 0.139, C.pale, C.bone)
  }
}
