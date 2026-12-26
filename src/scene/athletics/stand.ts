import { Batch, type P, type V } from './batch'
import { PI, white, iron } from './venue'

const limestone = 0xe1ddd1,
  shade = 0x9c9c91,
  rail = 0xa3aeae
const clear = 0x698795

function railing(b: Batch, a: V, c: V, h = 1.06, step = 1.5) {
  const point = (t: number, y: number): V => [
    a[0] + (c[0] - a[0]) * t,
    a[1] + (c[1] - a[1]) * t + y,
    a[2] + (c[2] - a[2]) * t,
  ]
  const d = Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / (b.lod ? step : 4))
  for (let i = 0; i <= d; i++) b.bar(point(i / d, 0), point(i / d, h), b.lod ? 0.029 : 0.05, rail)
  for (const y of b.lod ? [0.26, 0.56, h] : [h])
    b.bar(point(0, y), point(1, y), b.lod ? 0.021 : 0.046, rail)
}

function chair(b: Batch, x: number, y: number, z: number, colour: number) {
  // A moulded seat and a slightly tilted back, open at the underside.
  b.box(x, y + 0.215, z, 0.465, 0.085, 0.396, colour, 'stone', 0, false)
  b.quad(
    [x - 0.22, y + 0.215, z - 0.16],
    [x + 0.22, y + 0.215, z - 0.16],
    [x + 0.21, y + 0.51, z - 0.215],
    [x - 0.21, y + 0.51, z - 0.215],
    colour,
  )
  b.quad(
    [x - 0.19, y + 0.16, z - 0.16],
    [x - 0.19, y + 0.205, z + 0.1],
    [x - 0.19, y, z + 0.035],
    [x - 0.19, y, z - 0.14],
    shade,
    'metal',
  )
  b.quad(
    [x + 0.19, y + 0.16, z - 0.16],
    [x + 0.19, y + 0.205, z + 0.1],
    [x + 0.19, y, z + 0.035],
    [x + 0.19, y, z - 0.14],
    shade,
    'metal',
  )
}

function wing(b: Batch, sign: number) {
  const left = 13.15,
    right = 56.4,
    span = right - left,
    cx = (sign * (left + right)) / 2
  const z0 = 7.6,
    depth = 0.93,
    h = 0.335,
    y0 = 1.86,
    rows = 15
  const end = z0 - depth * rows,
    last = y0 + h * (rows - 1)
  // Opaque service wing below raked bleachers and a row of rear structural bays.
  b.box(cx, 0.735, -1.13, span, 1.47, 17.64, 0xaaa99e, 'stone', 0, false)
  b.box(cx, 2.83, -8.38, span, 5.66, 3.1, 0xbfc4be, 'stone', 0, false)
  b.box(cx, 1.48, 8.27, span, 0.48, 2.16, limestone, 'stone')
  b.box(cx, 1.73, 8.31, span, 0.19, 2.17, 0xd0cbbb, 'stone')
  b.box(cx, 1.07, 8.25, span, 0.17, 1.91, 0x888d85, 'stone')
  b.box(cx, 2.16, 9.31, span, 0.96, 0.22, limestone, 'stone')
  b.box(cx, 2.66, 9.31, span, 0.1, 0.29, white, 'stone')
  railing(b, [sign * left, 2.65, 9.32], [sign * right, 2.65, 9.32], 0.69)
  for (const side of [left + 0.125, right - 0.125]) {
    const x = sign * side
    b.quad([x, 0.08, 8.93], [x, 0.08, -9.94], [x, last, -9.94], [x, 1.49, 8.93], 0xc5c5b8)
    b.quad([x, 1.41, 8.93], [x, last, -9.94], [x, last, -6.7], [x, 1.81, 8.93], limestone)
    b.bar([x, 2.17, z0 + 0.24], [x, last + 0.45, end - 0.25], 0.148, limestone, 4, 'stone')
    railing(b, [x, 2.12, z0], [x, last + 0.4, end])
  }
  const unit = span / 3
  for (let row = 0; row < rows; row++) {
    const z = z0 - depth * (row + 0.5),
      y = y0 + row * h
    b.box(cx, y - 0.23, z, span - 0.2, 0.46, depth + 0.02, row % 2 ? 0xbebcb2 : 0xc8c6ba, 'stone')
    for (let col = 0; col < 3; col++) {
      const x = sign * (left + unit * (col + 0.5)),
        passage = col !== 1 && row >= 6 && row <= 10
      const shadeA = col === 1 ? 0x5db0c9 : 0xc3c4d4
      if (b.lod) {
        for (let j = 0; j < 22; j++) {
          if (passage && j >= 8 && j <= 13) continue
          const pale = col === 1 ? 0x6dbad1 : 0xd3d3de
          const colour = (row * 23 + j * 13) % 7 < 2 ? pale : shadeA
          chair(b, x + (j - 10.5) * 0.552, y, z - 0.015, colour)
        }
        // Two risers at each aisle for every row of seats.
        b.box(sign * (left + unit * col + 0.54), y + 0.085, z - 0.23, 1.03, 0.165, 0.45, 0xd1cfc4, 'stone')
        if (passage && row === 6) {
          b.box(x, y + 0.09, z - 0.16, 3.64, 0.18, 1.54, 0x555f5c)
          b.box(x, y + 0.81, z + 0.05, 3.3, 1.43, 0.16, 0x5c6660)
          for (const s of [-1, 1]) b.box(x + s * 1.64, y + 0.8, z - 0.98, 0.19, 1.66, 2.5, limestone)
        }
      } else {
        const tone = col === 1 ? 0x69b1c8 : 0xc8c7d6
        b.box(x, y + 0.17, z - 0.03, 12.37, 0.32, 0.54, tone, 'stone', 0, false)
      }
    }
  }

  b.box(cx, last - 0.2, -8.31, span, 0.4, 3.98, 0xcfcfc5, 'stone')
  b.box(cx, last - 0.7, -10.08, span, 0.69, 0.39, 0xdddcd4)
  b.box(cx, last - 0.94, -10.32, span, 0.15, 0.21, 0xaebbb5, 'metal')
  railing(b, [sign * left, last, -10.01], [sign * right, last, -10.01], 1.18, 2)
  b.bar([sign * left, last + 2.62, -9.78], [sign * right, last + 2.62, -9.78], 0.044, 0xd6dcda)
  for (let i = 0; i <= 7; i++) {
    const x = sign * (left + 0.35 + ((span - 0.7) * i) / 7)
    b.box(x, (last - 0.07) / 2, -9.92, 0.46, last - 0.07, 0.73, limestone, 'stone', 0, false)
    b.box(x, last + 1.63, -9.8, 0.14, 3.42, 0.155, 0xf0ede2, 'metal')
    if (b.lod) b.bar([x, 3.54, -9.89], [x, 5.48, -7.95], 0.175, limestone, 4, 'stone')
  }
  if (b.lod) {
    for (let i = 0; i < 7; i++) {
      const x = sign * (left + (span * (i + 0.5)) / 7)
      b.box(x, 2.0, -9.972, 4.75, 2.72, 0.073, 0x586e70, 'glass')
      b.box(x, 4.34, -9.982, 4.76, 1.26, 0.075, clear, 'glass')
      for (let k = -2; k <= 2; k++) b.box(x + k * 1.14, 2.73, -10.027, 0.071, 4.39, 0.067, rail, 'metal')
      b.box(x, 3.47, -10.05, 5.36, 0.23, 0.22, limestone)
      b.box(x, 0.47, 7.72, 4.11, 0.76, 0.15, 0x596565, 'metal')
      b.box(x + sign * 2.16, 0.49, 8.07, 0.51, 0.96, 1.34, limestone)
    }
    for (let col = 1; col < 3; col++) {
      const x = sign * (left + col * unit + 0.43)
      railing(b, [x, y0 + 0.18, z0], [x, last + 0.22, end], 0.89)
    }
  }
}

function canopy(b: Batch) {
  // Three bays of tensile fabric with a raised front and a scalloped perimeter.
  const width = 25.9,
    length = 15.2,
    hx = width / 2,
    pitch = width / 3
  const sample = (i: number, u: number, v: number): V => {
    const x = -hx + pitch * (i + u),
      back = -7.2
    const arch = Math.sin(PI * u)
    const y = 11.66 + v * 1.12 - 0.95 * Math.sin(PI * v) + arch * (0.94 - 0.24 * v)
    return [x, y, back + length * v + 0.18 * arch * (2 * v - 1)]
  }
  const w = b.lod ? 12 : 5,
    d = b.lod ? 14 : 4
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < w; j++) {
      for (let k = 0; k < d; k++) {
        const x = j / w,
          u = (j + 1) / w,
          z = k / d,
          v = (k + 1) / d
        b.quad(sample(i, x, z), sample(i, x, v), sample(i, u, v), sample(i, u, z), 0xeee7d4, 'stone')
      }
      for (const edge of [0, 1])
        b.bar(sample(i, j / w, edge), sample(i, (j + 1) / w, edge), 0.052, 0xd2d0c6)
    }
  }
  for (let p = 0; p <= 3; p++) {
    const x = -hx + p * pitch
    const low: V = [x, 10.44, -6.31],
      tip: V = [x, 13.95, -5.88],
      front: V = [x, 12.77, 8.0]
    b.bar(low, tip, 0.105, iron, 6)
    b.bar(tip, front, 0.032, iron)
    b.bar([x, 11.75, -7.25], front, 0.086, iron)
    b.bar([x, 10.15, -2.25], [x, 12.55, 7.85], 0.075, 0xa4a8a6)
    b.bar([x, 10.0, -2.4], [x, 11.72, -7], 0.079, rail)
    if (b.lod) {
      for (let j = 0; j < d; j++) {
        const i = p === 3 ? 2 : p,
          u = p === 3 ? 1 : 0
        b.bar(sample(i, u, j / d), sample(i, u, (j + 1) / d), 0.048, 0xc8c7b8)
      }
    }
  }
  b.bar([-hx, 12.76, 8.04], [hx, 12.76, 8.04], 0.072, 0xc6c7bd)
}

function pavilion(b: Batch) {
  const wall = 0xede7d9,
    stone = 0xc5bbab
  b.box(0, 1.77, -0.65, 25.9, 3.54, 18.6, 0xd3d1c7, 'stone', 0, false)
  b.box(0, 3.64, -0.4, 26.26, 0.4, 19.95, limestone)
  b.box(0, 2.7, 9.55, 21.75, 1.83, 0.53, wall)
  b.box(0, 1, 9.5, 21.7, 1.97, 0.48, 0xbdbab0)
  for (const x of [-6.8, 0, 6.8]) {
    b.box(x, 1.04, 9.78, 5.5, 1.78, 0.12, 0x596364, 'glass')
    b.box(x, 1.04, 9.87, 0.085, 1.75, 0.1, rail, 'metal')
  }
  // Central reading of the stand motto, without temporary event banners.
  if (b.lod && typeof document !== 'undefined')
    b.quad(
      [-8.8, 2.28, 9.842],
      [8.8, 2.28, 9.842],
      [8.8, 3.35, 9.842],
      [-8.8, 3.35, 9.842],
      0x734d43,
      'letters',
      [
        [0, 0],
        [1, 0],
        [1, 0.495],
        [0, 0.495],
      ],
    )
  if (b.lod) {
    // The real front wall has a round relief between the two halves of the motto.
    // Keep its profile without reproducing the official seal.
    const ring = (i: number, r: number): V => [
      Math.cos((i * PI) / 12) * r,
      2.82 + Math.sin((i * PI) / 12) * r,
      9.857,
    ]
    for (let j = 0; j < 24; j++) {
      b.quad(ring(j, 0.32), ring(j + 1, 0.32), ring(j + 1, 0.38), ring(j, 0.38), 0x7c5847)
      b.tri([0, 2.82, 9.848], ring(j, 0.31), ring(j + 1, 0.31), 0xc0a990)
    }
  }
  b.box(0, 7.38, -5.35, 24.32, 7.18, 9.98, wall)
  b.box(0, 11.01, -5.19, 24.94, 0.34, 10.84, 0xe1ddd2)
  b.box(0, 6.81, 0.036, 21.37, 5.65, 0.98, 0x6a7e82, 'glass')
  b.box(0, 6.67, 0.51, 23.75, 0.46, 0.63, stone)
  for (let i = -5; i <= 5; i++) b.box(i * 2.12, 6.83, 0.577, 0.123, 5.65, 0.16, rail, 'metal')
  for (let i = -1; i <= 1; i++) b.box(0, 6.83 + 2.65 * i, 0.55, 21.35, 0.105, 0.16, rail, 'metal')
  for (const s of [-1, 1]) {
    b.box(s * 11.27, 8.39, 0.36, 2.2, 4.97, 1.02, wall)
    for (let j = 0; j < 22; j++) {
      const dz = 10.13 - j * 0.385,
        y = 0.122 + (j + 1) * 0.168
      b.box(s * 11.98, y - 0.085, dz, 2.01, 0.17, 0.395, 0xb4b2a6, 'stone')
    }
    railing(b, [s * 10.93, 0.25, 10.28], [s * 10.93, 3.95, 1.8], 0.96)
    railing(b, [s * 13.02, 0.25, 10.28], [s * 13.02, 3.95, 1.8], 0.96)
    b.box(s * 12.52, 7.58, -4.12, 0.45, 6.82, 11.48, stone)
  }
  railing(b, [-10.85, 3.84, 9.47], [10.85, 3.84, 9.47])
  if (b.lod) {
    for (let i = 0; i < 4; i++) {
      const z = 2.2 + i * 0.83,
        y = 4.26 - i * 0.13
      b.box(0, y - 0.16, z, 19.12, 0.32, 0.91, 0xb3a796)
      for (let j = 0; j < 32; j++) chair(b, (j - 15.5) * 0.576, y, z, 0xbc7174)
    }
    for (const y of [2.04, 5.52, 8.38]) {
      b.box(0, y, -10.365, 22.05, 1.92, 0.105, clear, 'glass')
      for (let i = -7; i <= 7; i++) b.box(i * 1.55, y, -10.45, 0.081, 1.98, 0.083, 0xcccfc9, 'metal')
    }
  }
  canopy(b)
}

export function grandstand(b: Batch, stand: { center: P; angle: number }) {
  b.frame(stand.center, stand.angle)
  wing(b, 1)
  wing(b, -1)
  pavilion(b)
}
