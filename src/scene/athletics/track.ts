import { Batch, type P, type V } from './batch'
import { Venue, PI, white, markings, rect, stripe, arc, disc } from './venue'

function stadiumContour(h: number, r: number, n: number): P[] {
  const p: P[] = []
  for (let k = 0; k <= n; ++k) {
    const a = (PI * k) / n
    p.push([-Math.cos(a) * r, -h - r * Math.sin(a)])
  }
  for (let k = 0; k <= n; ++k) {
    const a = (PI * k) / n
    p.push([Math.cos(a) * r, h + r * Math.sin(a)])
  }
  return p
}
function belt(b: Batch, h: number, r: number, w: number, col: number, y: number, paint = false) {
  const n = b.lod ? 80 : 29
  const u = stadiumContour(h, r, n),
    v = stadiumContour(h, r + w, n)
  const at = (p: P): V => [p[0], y, p[1]]
  for (let k = 0; k < u.length; k++) {
    const j = (k + 1) % u.length
    b.quad(at(u[k]), at(u[j]), at(v[j]), at(v[k]), col, paint ? 'paint' : 'ground')
  }
}

/** Direction +1 places netting behind the southern goal line. */
export function goal(v: Venue, x: number, z: number, sign: number, w = 7.32, h = 2.44, depth = 1.7) {
  const b = v.b,
    back = z + sign * depth,
    left = x - w / 2,
    right = x + w / 2
  v.link('goal net', [left, back], [right, back], 0.085)
  for (const xx of [left, right]) v.link('goal post', [xx, z], [xx, back], 0.094)
  if (!b) return
  const r = w > 5 ? 0.066 : 0.046
  for (const xx of [left, right]) {
    b.bar([xx, 0.09, z], [xx, h, z], r, white, b.lod ? 7 : 4)
    b.bar([xx, 0.1, back], [xx, h - 0.16, back], r * 0.56, white)
    b.bar([xx, h, z], [xx, h - 0.16, back], r * 0.72, white)
    if (b.lod) {
      b.bar([xx, 0.11, z], [xx, 0.11, back], r * 0.7, white)
      b.mesh([xx, z], [xx, back], 0.115, h - 0.16, 0xdad9cb, 0.2)
    }
  }
  b.bar([left, h, z], [right, h, z], r, white, b.lod ? 7 : 4)
  b.bar([left, h - 0.16, back], [right, h - 0.16, back], r * 0.64, white)
  if (b.lod) {
    b.bar([left, 0.1, back], [right, 0.1, back], 0.04, white)
    b.mesh([left, back], [right, back], 0.12, h - 0.16, 0xe6e8e3, 0.2)
    b.quad([left, h, z], [right, h, z], [right, h - 0.16, back], [left, h - 0.16, back], 0xe6e8e3, 'wire', [
      [0, 0],
      [w * 5, 0],
      [w * 5, depth * 5],
      [0, depth * 5],
    ])
  }
}

export function grass(b: Batch, x: number, z: number, w: number, d: number, count: number, east = false) {
  const pair = east ? [0x729e53, 0x7fa85a] : [0x588f45, 0x70a554]
  for (let i = 0; i < count; i++)
    b.tile(x, z - d / 2 + ((i + 0.5) * d) / count, w, d / count, 0.097, pair[i % 2])
}
function soccer(v: Venue, r: number, half: number) {
  const b = v.b,
    x = v.east ? 33.8 : 32.3,
    z = v.east ? 52.4 : 51.4
  if (b) {
    const ink = b.lod ? 0.115 : 0.18,
      p = 0xe3ead7
    // Turf fitted to the straightaways, clipping the four corners to the track infield.
    const n = 22
    const edge = (z: number) =>
      Math.min(r - 0.1, Math.sqrt(Math.max(0, (r - 0.24) ** 2 - Math.max(0, Math.abs(z) - half) ** 2)))
    const turf: P[] = []
    for (let k = 0; k <= n; k++) {
      const zz = (k / n - 0.5) * 2 * (z + 1.85)
      turf.push([edge(zz), zz])
    }
    const hole: P[] = [
      ...turf,
      ...turf
        .slice()
        .reverse()
        .map(([x, z]): P => [-x, z]),
    ]
    // Physically disjoint turf and red infield apron avoid z-fighting at distant views.
    b.panel(stadiumContour(half, r, b.lod ? 80 : 29), 0.097, v.east ? 0xad5949 : 0xac5546, 'ground', [hole])
    for (let k = 0; k < n; k++) {
      const z0 = (k / n - 0.5) * 2 * (z + 1.85),
        z1 = ((k + 1) / n - 0.5) * 2 * (z + 1.85)
      const a = edge(z0),
        d = edge(z1)
      const tone = v.east ? [0x839e54, 0x789754] : [0x558648, 0x72a054]
      b.quad([-a, 0.097, z0], [-d, 0.097, z1], [d, 0.097, z1], [a, 0.097, z0], tone[k % 2], 'ground')
    }
    rect(b, 0, 0, x * 2, z * 2, ink, p)
    stripe(b, [-x, 0], [x, 0], ink, p)
    arc(b, 0, 0, 9.15, ink, 0, 2 * PI, p)
    disc(b, 0, 0, 0.19, p, 15, markings)
    for (const s of [-1, 1]) {
      rect(b, 0, s * (z - 8.25), 40.32, 16.5, ink, p)
      rect(b, 0, s * (z - 2.75), 18.32, 5.5, ink, p)
      const a = s === 1 ? -PI / 2 : PI / 2
      arc(b, 0, s * (z - 11), 9.15, ink, a - 0.924, a + 0.924, p)
      disc(b, 0, s * (z - 11), 0.168, p, 12, markings)
      for (const j of [-1, 1]) {
        const start = Math.atan2(-s, -j)
        if (b.lod) {
          arc(b, j * x, s * z, 0.97, ink, start - PI / 4, start + PI / 4, p)
          b.bar([j * x, 0.09, s * z], [j * x, 1.64, s * z], 0.022, white)
          b.tri([j * x, 1.65, s * z], [j * x + 0.39, 1.55, s * z + 0.1], [j * x, 1.36, s * z], 0xe8be55)
        }
      }
    }
  }
  for (const side of [-1, 1]) goal(v, 0, side * z, side)
}

function laneTicks(b: Batch, half: number, r: number, lane: number) {
  const chalk = 0xe8daca
  for (const side of [-1, 1]) {
    const z = side * (half - 0.55)
    stripe(b, [side * r, z], [side * (r + 8 * lane), z], b.lod ? 0.13 : 0.24, chalk)
    for (let i = 0; i < 8; ++i) {
      const radius = r + i * lane
      const a = (i * lane * 2 * PI) / (radius + 0.3)
      const pt = (offset: number): P => [
        side * (radius + offset) * Math.cos(a),
        side * (half + (radius + offset) * Math.sin(a)),
      ]
      stripe(b, pt(0), pt(lane), b.lod ? 0.09 : 0.16, chalk)
      if (!b.lod) continue
      for (let k = 0; k < 7; k++) {
        const zz = -half + 7.2 + k * 11.3
        stripe(
          b,
          [side * (radius + 0.23), zz],
          [side * (radius + 0.57), zz],
          0.073,
          k % 2 ? 0xeee5c3 : 0xd69265,
        )
      }
      // Painted lane numbers. The last, eighth lane is next to the outside curb.
      const segments = ['bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg'][i]
      const px = side * (radius + lane * 0.5),
        pz = z - side * 1.48
      for (const key of segments) {
        const j = 'abcdefg'.indexOf(key)
        const ux = [0, 1, 1, 0, -1, -1, 0][j],
          uz = [-2, -1, 1, 2, 1, -1, 0][j]
        b.tile(
          px + side * 0.18 * ux,
          pz + side * 0.27 * uz,
          ux === 0 ? 0.4 : 0.069,
          ux === 0 ? 0.073 : 0.51,
          markings,
          chalk,
          'paint',
        )
      }
    }
  }
}

function stadiumFence(v: Venue, half: number, r: number) {
  const b = v.b
  const pier = r + (v.east ? 0.98 : 0.66)
  const h = v.east ? 3.7 : 3.35
  if (v.east) {
    // Stands form the west perimeter. Leave the athletes' apron open along the long-jump pit.
    v.fence([pier, -half], [pier, half], h, { at: half, width: 5.8 })
  } else {
    v.fence([-pier, -half], [-pier, half], h, { at: half + 13, width: 5.6 })
    v.fence([pier, -half], [pier, half], h, { at: half + v.access[1], width: 5.6 })
  }
  for (const side of [-1, 1]) {
    const n = 34
    const point = (k: number): P => [
      Math.cos((PI * k) / n) * pier,
      side * (half + Math.sin((PI * k) / n) * pier),
    ]
    for (let i = 0; i < n; i++) {
      if (v.east && (i >= 31 || (side > 0 && i >= 25 && i <= 26))) continue
      if (!v.east && ((side === 1 && i >= 11 && i < 13) || (side === -1 && i >= 7 && i < 9))) continue
      v.fence(point(i), point(i + 1), h)
    }
    // Floodlights stand outside the long straights. They do not occupy a lane.
    for (const j of [-1, 1]) {
      const xx = side * (pier + 0.62)
      const zz = j * (half - 8.5)
      v.lamp(xx, zz, true, (side * PI) / 2)
    }
  }
  if (v.east && b) {
    // Sand pit and take-off strip between the west straight and the spectators' stand.
    const x = -r - 3.3
    b.tile(x, -1.2, 6.06, 97, 0.086, 0xb66653)
    b.tile(x, -28, 1.38, 41, 0.099, 0xa35949)
    b.tile(x, -2.4, 3.13, 9.54, 0.101, 0xdfc69d)
    for (const m of [-1, 1]) stripe(b, [x + m * 0.65, -42], [x + m * 0.65, -7.2], 0.09)
    stripe(b, [x - 0.7, -9.2], [x + 0.7, -9.2], 0.22)
  }
}

export function track(v: Venue) {
  const b = v.b,
    half = v.east ? 43.5 : 42.6,
    r = v.east ? 36.25 : 34.8,
    lane = v.east ? 1.17 : 1.1
  const rim = r + lane * 8
  if (b) {
    const curb = stadiumContour(half, rim + 0.52, b.lod ? 80 : 29)
    for (let i = 0; i < curb.length; ++i) {
      const [x, z] = curb[i],
        [xx, zz] = curb[(i + 1) % curb.length]
      b.quad([x, 0.001, z], [xx, 0.001, zz], [xx, 0.083, zz], [x, 0.083, z], 0x999f92)
    }
    belt(b, half, rim, 0.52, 0xb4b9ad, 0.083)
    const palette = v.east ? [0xb26050, 0xb96451] : [0xb85f4a, 0xb25442]
    for (let i = 0; i < 8; ++i) belt(b, half, r + lane * i, lane, palette[i % 2], 0.086)
    for (let i = 0; i <= 8; ++i) {
      const paint = b.lod ? 0.073 : 0.116
      belt(b, half, r + lane * i - paint / 2, paint, i === 0 ? white : 0xead6c8, 0.107, true)
    }
    laneTicks(b, half, r, lane)
    // Athletics sectors are real geometry at both ends. Leave the straightaways clear.
    for (const s of [-1, 1]) {
      const z = s * (half + 19.1)
      b.box(-10 * s, 0.48, z, 6.05, 0.79, 3.6, 0x4585a9, 'stone')
      if (b.lod) {
        disc(b, 13 * s, z, 1.35, 0xb9b8aa, 22)
        arc(b, 13 * s, z, 1.31, 0.085)
        b.box(-10 * s, 0.9, z, 6.07, 0.075, 3.62, 0x82b2bc, 'stone')
        for (const i of [-1, 1])
          b.bar([-10 * s + i * 3.25, 0.09, z], [-10 * s + i * 3.25, 2.24, z], 0.031, 0xe6e4d9)
      }
    }
  }
  for (const s of [-1, 1]) v.stop('jump mat', -10 * s, s * (half + 19.1), 6.08, 3.62)
  soccer(v, r, half)
  stadiumFence(v, half, rim)
}
