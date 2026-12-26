import { type V } from './batch'
import { Venue, PI, baseY, white, markings, rect, stripe, arc, disc, iron, frameGreen } from './venue'
import { goal, grass } from './track'

function hoop(v: Venue, x: number, z: number, s: number) {
  const b = v.b,
    frame = 0x358978
  const mast = z + s * 1.7
  v.stop('basketball mast', x, mast, 0.25, 0.29)
  if (!b) return
  b.box(x, 1.89, mast, 0.2, 3.64, 0.235, frame, 'metal', 0, false)
  b.box(x, 3.24, z + s * 0.44, 0.16, 0.14, 2.64, frame, 'metal')
  b.box(x, 3.54, z - s * 0.92, 1.8, 1.07, 0.061, 0xacccc7, 'metal')
  if (!b.lod) return
  b.box(x, 0.145, mast, 0.42, 0.103, 0.5, iron, 'metal')
  b.bar([x, 3.72, mast], [x, 3.28, z - s * 0.72], 0.061, frame)
  b.bar([x, 3.27, mast], [x, 3.88, z - s * 0.72], 0.055, frame)
  b.bar([x, 3.85, z - s * 0.78], [x, 3.16, z - s * 0.78], 0.041, frame)
  const edge = (x1: number, y1: number, x2: number, y2: number, c: number, r: number) =>
    b.bar([x + x1, y1, z - s * 0.963], [x + x2, y2, z - s * 0.963], r, c)
  for (const i of [-1, 1]) {
    edge(i * 0.865, 3.028, i * 0.865, 4.045, white, 0.036)
    edge(-0.87, 3.536 + i * 0.505, 0.87, 3.536 + i * 0.505, white, 0.036)
    edge(i * 0.29, 3.082, i * 0.29, 3.577, 0xeeeae2, 0.031)
    edge(-0.29, 3.342 + i * 0.234, 0.29, 3.342 + i * 0.234, 0xeeeae2, 0.031)
  }
  const ring = (i: number, r: number, h: number): V => [
    x + r * Math.cos((i * PI) / 7),
    h,
    z - s * 1.34 + r * Math.sin((i * PI) / 7),
  ]
  b.bar([x, 3.13, z - s * 0.94], [x, 3.13, z - s * 1.23], 0.035, 0xcd5637)
  for (let i = 0; i < 14; i++) {
    b.bar(ring(i, 0.229, 3.13), ring(i + 1, 0.229, 3.13), 0.0178, 0xcc542d)
    if (i % 2 === 0) {
      b.bar(ring(i, 0.22, 3.11), ring(i + 1, 0.145, 2.78), 0.0081, white, 3)
      b.bar(ring(i, 0.22, 3.11), ring(i - 1, 0.145, 2.78), 0.0081, white, 3)
    }
  }
}

function basket(v: Venue, x: number, z: number) {
  const b = v.b,
    ink = 0xe7e9e6
  if (b) {
    const t = b.lod ? 0.068 : 0.136
    const key = v.east ? 0xc27161 : 0xcd664c
    b.tile(x, z, 15, 28, 0.089, v.east ? 0x5280aa : 0x4387ac)
    rect(b, x, z, 15, 28, t, ink)
    disc(b, x, z, 1.8, key, b.lod ? 27 : 14)
    arc(b, x, z, 1.8, t, 0, PI * 2, ink)
    stripe(b, [x - 7.5, z], [x + 7.5, z], t, ink)
    for (const s of [-1, 1]) {
      const keyZ = z + s * (14 - 2.88)
      b.tile(x, keyZ, 4.88, 5.76, 0.096, key)
      const center = z + s * (14 - 5.76)
      disc(b, x, center, 1.8, key, b.lod ? 24 : 14)
      rect(b, x, keyZ, 4.88, 5.76, t, ink)
      arc(b, x, center, 1.8, t, 0, PI * 2, ink)
      const base = z + s * 14,
        axis = (-s * PI) / 2
      const r = 6.76,
        theta = Math.asin(6.59 / r)
      arc(b, x, base - s * 1.34, r, t, axis - theta, axis + theta, ink)
      for (const i of [-1, 1])
        stripe(b, [x + i * 6.59, base], [x + i * 6.59, base - s * (1.34 + Math.cos(theta) * r)], t, ink)
      if (b.lod) arc(b, x, base - s * 1.34, 1.25, t, axis - PI / 2, axis + PI / 2, ink)
    }
  }
  hoop(v, x, z - 14, -1)
  hoop(v, x, z + 14, 1)
}
export function basketball(v: Venue) {
  const b = v.b
  // OSM road width overlaps the north-west corner by about 0.9 m.
  if (v.east) b?.tile(0, 0.47, 56.74, 97.39, baseY, 0x426e8f)
  else b?.panel(v.shell, baseY, 0x458d8a)
  const cols = v.east ? 3 : 4,
    rows = v.east ? 3 : 2
  const w = v.east ? 56.1 : 75.2,
    d = v.east ? 96.88 : 71,
    oz = v.east ? 0.44 : 0
  for (let j = 0; j < rows; j++) {
    const z = ((j + 0.5) / rows - 0.5) * d + oz
    for (let i = 0; i < cols; i++) {
      const x = ((i + 0.5) / cols - 0.5) * w
      basket(v, x, z)
    }
    if (j > 0) {
      // Secondary fencing has sideline gaps on both sides.
      const hz = z - d / (2 * rows)
      v.fence([-w / 2 + 2.6, hz], [w / 2 - 2.6, hz], 3.9, { at: w / 2 - 2.6, width: 2.15 })
    }
  }
  v.cage(-w / 2, -d / 2 + oz, w / 2, d / 2 + oz, 4.7)
  for (const side of [-1, 1])
    for (const z of [-0.39, -0.14, 0.14, 0.39]) {
      v.lamp(side * (w / 2 - 0.16), z * d, false, (side * PI) / 2)
    }
}

function racquetNet(v: Venue, x: number, z: number, extent: number, hi: number, lo: number) {
  const b = v.b
  v.stop('net', x, z, extent * 2 + 0.1, 0.115)
  if (!b) return
  for (const s of [-1, 1]) {
    b.bar([x + s * extent, 0.08, z], [x + s * extent, hi + 0.075, z], 0.056, frameGreen, b.lod ? 7 : 4)
    b.bar([x + s * extent, hi, z], [x, hi - 0.07, z], 0.032, white)
  }
  if (b.lod) {
    b.mesh([x - extent, z], [x + extent, z], lo, hi - 0.062, 0x344846, 0.11)
    b.bar([x - extent, lo, z], [x + extent, lo, z], 0.015, 0xb6baa7)
  }
}

function singleTennis(v: Venue, x: number, z: number) {
  const b = v.b
  if (b) {
    const t = b.lod ? 0.074 : 0.124
    b.tile(x, z, 10.97, 23.77, 0.095, 0x598998)
    rect(b, x, z, 10.97, 23.77, t)
    rect(b, x, z, 8.23, 23.77, t)
    rect(b, x, z, 8.23, 12.8, t)
    stripe(b, [x, z - 6.4], [x, z + 6.4], t)
    if (b.lod) for (const s of [-1, 1]) stripe(b, [x, z + s * 11.875], [x, z + s * 11.57], t)
  }
  racquetNet(v, x, z, 6.38, 1.145, 0.1)
}

export function tennis(v: Venue) {
  const b = v.b
  // The north drive locally clips the OSM outline. Keep the playable surface inside the road edge.
  if (v.east) b?.panel(v.shell, baseY, 0x488578)
  else b?.tile(0, 0.73, 54.69, 70.94, baseY, 0x488578)
  if (v.east) {
    for (const x of [-21.5, -3.25, 14.77]) {
      singleTennis(v, x, -14.67)
      if (x > -10) singleTennis(v, x, 22.54)
    }
    const top = -32.44,
      bottom = 39.88,
      left = -29.86,
      right = 23,
      cutX = -11.38,
      cutZ = 4.77
    v.fence([left, top], [right, top])
    v.fence([left, top], [left, cutZ])
    v.fence([left, cutZ], [cutX, cutZ])
    v.fence([cutX, cutZ], [cutX, bottom], 4.4, { at: 13, width: 3.8 })
    v.fence([cutX, bottom], [right, bottom])
    v.fence([right, top], [right, bottom], 4.4, { at: v.access[1] - top, width: 4.2 })
    v.fence([cutX + 2.2, 3.87], [right - 2.25, 3.87], 3.7)
    for (const x of [left + 0.16, right - 0.16])
      for (const z of [-28, -1]) v.lamp(x, z, false, x > 0 ? PI / 2 : -PI / 2)
    for (const x of [cutX + 0.19, right - 0.16])
      for (const z of [9.5, 35]) v.lamp(x, z, false, x > 0 ? PI / 2 : -PI / 2)
  } else {
    for (const x of [-18.1, 0, 18.1]) for (const z of [-18.32, 18.32]) singleTennis(v, x, z)
    v.cage(-27.01, -34.57, 27.01, 36.01, 4.6)
    v.fence([-23.5, 0], [23.5, 0], 3.6, { at: 23.5, width: 2.3 })
    for (const s of [-1, 1]) for (const z of [-30, -6, 6, 30]) v.lamp(s * 26.84, z, false, (s * PI) / 2)
  }
}

function singleVolley(v: Venue, x: number, z: number) {
  const b = v.b
  if (b) {
    const t = b.lod ? 0.085 : 0.149
    b.tile(x, z, 9, 18, 0.094, 0xbf775d)
    rect(b, x, z, 9, 18, t)
    for (const line of [-3, 0, 3]) stripe(b, [x - 4.5, z + line], [x + 4.5, z + line], t)
  }
  racquetNet(v, x, z, 5.43, 2.49, 1.51)
}

function smallFootball(v: Venue, x: number, z: number) {
  const b = v.b
  if (b) {
    const t = b.lod ? 0.112 : 0.165
    grass(b, x, z, 22.01, 54.6, 16)
    rect(b, x, z, 18.8, 44, t)
    stripe(b, [x - 9.4, z], [x + 9.4, z], t)
    arc(b, x, z, 3, t)
    for (const s of [-1, 1]) {
      rect(b, x, z + s * 19.25, 10, 5.5, t)
      disc(b, x, z + s * 15.1, 0.14, white, 13, markings)
    }
  }
  for (const s of [-1, 1]) goal(v, x, z + s * 22, s, 3.6, 2.05, 1.14)
}

export function volleyball(v: Venue) {
  const b = v.b
  b?.panel(v.shell, baseY, 0x548b7d)
  if (v.east) {
    for (const x of [-19.0, 0, 19.0]) singleVolley(v, x, 0)
    v.cage(-28.97, -10.75, 28.97, 10.75, 3.55)
    for (const s of [-1, 1])
      for (const x of [-25, -10, 14, 25]) v.lamp(x, s * 10.51, false, s === 1 ? PI : 0)
  } else {
    // The OSM aggregate is still labelled volleyball. The northern section
    // contains two enclosed football pitches in the official plan and 2024 report.
    for (const x of [-9.45, 13.12]) smallFootball(v, x, -8.1)
    for (const x of [-13.64, 1.29]) singleVolley(v, x, 31.3)
    const top = -35.4,
      split = 19.18,
      left = -21.05,
      right = 24.32,
      cutX = 8.3,
      bottom = 42.4
    v.fence([left, top], [right, top], 5.03)
    v.fence([left, top], [left, split], 5.03, { at: v.access[1] - top, width: 4.55 })
    v.fence([right, top], [right, split], 5.03, { at: 19, width: 3.65 })
    v.fence([1.84, top], [1.84, split], 4.9, { at: v.access[1] - top, width: 3.72 })
    v.fence([left, split], [right, split], 4.9, { at: 14.3, width: 3.68 })
    v.fence([left, split], [left, bottom], 3.35, { at: 11, width: 3.58 })
    v.fence([left, bottom], [cutX, bottom], 3.35)
    v.fence([cutX, split], [cutX, bottom], 3.35)
    for (const x of [left + 0.18, right - 0.18])
      for (const z of [-30, -10, 14]) v.lamp(x, z, false, x > 0 ? PI / 2 : -PI / 2)
  }
}
