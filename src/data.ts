export type Point = [number, number]
export type Poly = Point[][]
export interface Place {
  id: string
  name: string
  aliases: string[]
  category: string
  profile: string
  center: Point
  angle: number
  height: number
  levels?: number
  description: string
  shapeBasis: string
  basis?: string
  degree?: number
  source: string
  locationNote?: string
  node: number | null
  access?: Point
  solids?: Poly[]
  rings: Poly[]
  width?: number
  length?: number
  osm?: string
  navigable?: boolean
}
export interface Deck {
  id: string
  a: Point
  b: Point
  p?: Point[]
  width: number
  rise: number
  style: string
}
export interface Street {
  id: string
  p: Point[]
  kind: string
  name: string
  walk: boolean
  width: number
  bridge: boolean
  source: string
}
export interface Campus {
  origin: Point
  boundary: Poly
  walkBoundary: Poly
  water: Poly[]
  buildings: Place[]
  fields: Place[]
  places: Place[]
  roads: Street[]
  rail: Point[][]
  decks: Deck[]
  lawns: Poly[]
  context: [Point[], number][]
  terraces: [string, Poly][]
}
export interface Graph {
  nodes: Point[]
  edges: [number, number][]
  way: string[]
}
export type Tree = [number, number, number, number, number, number]
export interface Landscape {
  trees: Tree[]
  lamps: [number, number, number][]
  props: [string, number, number, number][]
}
export interface Asset {
  path: string
  size: number
  tris: number
  min: number[]
  max: number[]
  key?: string
  near?: boolean
  shadow?: boolean
}
export interface Tile {
  key: string
  ids: string[]
  far: Asset
  near: Asset
}
export interface Sign {
  id: string
  p: Point
  y: number
  w: number
  h: number
  a: number
  light: boolean
  vertical?: boolean
  round?: boolean
  text?: string
}
export interface Manifest {
  version: number
  parts: Tile[]
  site: Asset[]
  signs: Sign[]
}
export interface Photo {
  id: string
  title: string
  src: string
  author: string
  matches: string[]
  url: string
  license: string
  licenseUrl: string
  date?: string
  changes?: string
}
export interface LinkRef {
  title: string
  url: string
  matches: string[]
  publisher: string
  note: string
  kind: string
}
export type Mode = 'orbit' | 'walk' | 'fly' | 'tour'
export type Weather = '晴天' | '多云' | '阴天' | '小雨' | '雾天'
export type Season = '春季' | '夏季' | '秋季' | '冬季'
export type Quality = 0 | 1 | 2 | 3
export interface Settings {
  hour: number
  weather: Weather
  season: Season
  quality: Quality
  dark: boolean
  labels: boolean
  trees: boolean
  shadows: boolean
  showStats: boolean
  map: boolean
  speed: number
  motion: boolean
  life: boolean
}
export const Q_NAMES = ['低', '中', '高', '极高']
export const SEASONS: Season[] = ['春季', '夏季', '秋季', '冬季']
export const WEATHERS: Weather[] = ['晴天', '多云', '阴天', '小雨', '雾天']
export const DEFAULTS: Settings = {
  hour: 15.5,
  season: '春季',
  weather: '晴天',
  quality: 2,
  dark: false,
  labels: true,
  trees: true,
  shadows: true,
  showStats: false,
  map: true,
  speed: 1,
  motion: true,
  life: true,
}
export const mobile = matchMedia('(max-width: 740px), (pointer: coarse) and (max-width: 1024px)').matches
export const asset = (url: string) => import.meta.env.BASE_URL + url
export async function read<T>(url: string): Promise<T> {
  const r = await fetch(asset(url))
  if (!r.ok) throw Error(url + ' ' + r.status)
  return (await r.json()) as T
}
export async function loadData() {
  const [campus, graph, landscape, models, photos, links] = await Promise.all([
    read<Campus>('data/campus.json'),
    read<Graph>('data/navigation.json'),
    read<Landscape>('data/landscape.json'),
    read<Manifest>('models/manifest.json'),
    read<Photo[]>('photos/index.json'),
    read<LinkRef[]>('photos/links.json'),
  ])
  const places = [...campus.buildings, ...campus.fields, ...campus.places]
  const byId = new Map(places.map(b => [b.id, b]))
  return { campus, graph, landscape, models, photos, links, places, byId }
}
export type Data = Awaited<ReturnType<typeof loadData>>
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const smooth = (x: number) => {
  let y = clamp(x)
  return y * y * (3 - 2 * y)
}
export const ease = (t: number) => 1 - Math.exp(-t)
export const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const offset = (p: Point, a: number, x: number, z: number): Point => [
  p[0] + x * Math.cos(a) - z * Math.sin(a),
  p[1] + x * Math.sin(a) + z * Math.cos(a),
]
export function rng(seed = 31) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export function pointIn(p: Point, r: Point[]) {
  let inside = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i],
      b = r[j]
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside
  }
  return inside
}
export function contains(p: Point, g: Poly) {
  return !!g[0] && pointIn(p, g[0]) && !g.slice(1).some(r => pointIn(p, r))
}
export function segment(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))
  const q: Point = [a[0] + t * dx, a[1] + t * dz]
  return { q, t, d: distance(p, q) }
}
export function bounds(r: Point[]) {
  const xs = r.map(q => q[0]),
    zs = r.map(q => q[1])
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    zmin = Math.min(...zs),
    zmax = Math.max(...zs)
  return {
    xmin,
    xmax,
    zmin,
    zmax,
    w: xmax - xmin,
    d: zmax - zmin,
    c: [(xmin + xmax) / 2, (zmin + zmax) / 2] as Point,
  }
}
export function formatTime(h: number) {
  const t = Math.round(h * 60)
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
}
export const formatM = (s: number) => (s >= 1000 ? (s / 1000).toFixed(2) + ' 公里' : Math.round(s) + ' 米')
export const formatETA = (s: number) => Math.max(1, Math.ceil(s / 1.32 / 60)) + ' 分钟'
export const searchKey = (s: string) =>
  s
    .trim()
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·（）()#、\-]/g, '')
// Short phonetic inputs complement local names used by students.
const phonetic: Record<string, string[]> = {
  w544282891: ['tsg', 'tushuguan', 'library'],
  w288190697: ['wll', 'wulilou', 'physics'],
  w535583343: ['gxdl', 'jmgg', 'jingmiguangpu', 'optics'],
  w288190693: ['yj', 'yijiao', '1j'],
  w288190692: ['ej', 'erjiao', '2j'],
  w288190683: ['sj', 'sanjiao', '3j'],
  w288190684: ['sijiao', '4j'],
  w288190701: ['xzl', 'xingzhenglou', 'admin'],
  w288190702: ['tyg', 'tiyuguan', 'gym'],
  w288190703: ['dh', 'dahuo', 'student center'],
  eastgate: ['dm', 'dongmen', 'east gate'],
  westgate: ['xm', 'ximen', 'guanghuamen', 'west gate'],
  northgate: ['bm', 'beimen', 'north gate'],
  southgate: ['nm', 'nanmen', 'south gate'],
  blossom: ['yhbd', 'yinghua', 'sakura'],
  r3900454: ['rwl', 'renwenlou'],
  w293675413: ['xyt', 'xiayuting'],
  w288194924: ['qsg', 'qiushige'],
  w249854308: ['dcy', 'dongcaochang', 'east stadium'],
  w249854310: ['xicao', 'xicaochang', 'west stadium'],
}
function oneEdit(a: string, b: string) {
  if (a.length > b.length) return oneEdit(b, a)
  let i = 0,
    j = 0,
    errors = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
      continue
    }
    if (++errors > 1) return false
    if (a.length === b.length) i++
    j++
  }
  return errors + (b.length - j) + (a.length - i) <= 1
}
export function findPlaces(list: Place[], input: string, limit = 18) {
  const raw = searchKey(input),
    key = raw.replace(/^(?:华东师范大学|华师大|ecnu)/, '').replace(/^闵行校区/, '')
  if (!key) return list.slice(0, limit)
  const scores = list.map(p => {
    const names = [p.name, ...p.aliases, p.category, ...(phonetic[p.id] || [])].map(searchKey)
    let score = Infinity
    for (let i = 0; i < names.length; i++) {
      const w = names[i]
      if (!w) continue
      const k = w.indexOf(key)
      if (k >= 0) {
        score = Math.min(
          score,
          (w === key ? 0 : 3) + (i === 0 ? 0 : 1) + k * 0.3 + (w.length - key.length) * 0.025,
        )
        continue
      }
      let l = -1
      for (const ch of key) {
        l = w.indexOf(ch, l + 1)
        if (l < 0) break
      }
      if (l >= 0) score = Math.min(score, 10 + l * 0.1)
      else if (key.length >= 3 && Math.abs(w.length - key.length) <= 1 && oneEdit(key, w))
        score = Math.min(score, 16 + i * 0.2)
    }
    return { p, score }
  })
  return scores
    .filter(s => isFinite(s.score))
    .sort((a, b) => a.score - b.score || a.p.name.localeCompare(b.p.name, 'zh-Hans-CN-u-kn-true'))
    .slice(0, limit)
    .map(v => v.p)
}
