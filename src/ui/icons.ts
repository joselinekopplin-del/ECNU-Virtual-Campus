import {
  Search,
  MapPinned,
  Map,
  MapPin,
  BookOpen,
  GraduationCap,
  Landmark,
  Building2,
  School,
  Microscope,
  FlaskConical,
  Volleyball,
  Footprints,
  Plane,
  Orbit,
  Route,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  LocateFixed,
  Navigation,
  Maximize,
  Minimize,
  Plus,
  Minus,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  X,
  Settings2,
  Settings,
  Sun,
  Moon,
  CloudSun,
  Cloud,
  CloudRain,
  CloudFog,
  Flower2,
  Leaf,
  Snowflake,
  HelpCircle,
  Layers,
  Home,
  Focus,
  Expand,
  Shrink,
  Images,
  ArrowUpRight,
  House,
  Utensils,
  ShoppingBag,
  Theater,
  EyeOff,
  Atom,
  SunMedium,
  Scan,
  Waypoints,
  Bike,
  Trees,
  AudioWaveform,
  Waves,
  Move3d,
  RotateCcw,
  CirclePlay,
} from 'lucide'
const set = {
  Search,
  MapPinned,
  Map,
  MapPin,
  BookOpen,
  GraduationCap,
  Landmark,
  Building2,
  School,
  Microscope,
  FlaskConical,
  Volleyball,
  Footprints,
  Plane,
  Orbit,
  Route,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  LocateFixed,
  Navigation,
  Maximize,
  Minimize,
  Plus,
  Minus,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  X,
  Settings2,
  Settings,
  Sun,
  Moon,
  CloudSun,
  Cloud,
  CloudRain,
  CloudFog,
  Flower2,
  Leaf,
  Snowflake,
  HelpCircle,
  Layers,
  Home,
  Focus,
  Expand,
  Shrink,
  Images,
  ArrowUpRight,
  House,
  Utensils,
  ShoppingBag,
  Theater,
  EyeOff,
  Atom,
  SunMedium,
  Scan,
  Waypoints,
  Bike,
  Trees,
  AudioWaveform,
  Waves,
  Move3d,
  RotateCcw,
  CirclePlay,
}
export type Glyph = keyof typeof set
export function icon(name: Glyph, size = 21, stroke = 1.85) {
  const svg = (set[name] || MapPin)
    .map(
      ([element, attrs]) =>
        '<' +
        element +
        ' ' +
        Object.entries(attrs || {})
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')
  return (
    '<svg aria-hidden="true" class="ico ico-' +
    name +
    '" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
    stroke +
    '">' +
    svg +
    '</svg>'
  )
}
export const button = (id: string, glyph: Glyph, title: string, classes = '', size = 21) =>
  '<button type="button" class="ib ' +
  classes +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '" data-do="' +
  id +
  '">' +
  icon(glyph, size) +
  '</button>'
export function placeIcon(p: { profile: string; category: string; id: string }): Glyph {
  let type: Record<string, Glyph> = {
    library: 'BookOpen',
    optics: 'Microscope',
    physics: 'Atom',
    teaching: 'School',
    chemistry: 'FlaskConical',
    greenchem: 'FlaskConical',
    stadium: 'Volleyball',
    bridge: 'Waypoints',
    admin: 'Landmark',
  }
  if (p.id === 'r3905613') return 'Waves'
  if (type[p.profile]) return type[p.profile]
  let categories: Record<string, Glyph> = {
    校门: 'Landmark',
    教学: 'GraduationCap',
    科研: 'FlaskConical',
    行政: 'Building2',
    住宿: 'House',
    体育: 'Volleyball',
    文化: 'Theater',
    景观: 'Trees',
    服务: 'ShoppingBag',
    餐饮: 'Utensils',
  }
  return categories[p.category] || 'MapPin'
}
export const text = (s: string | number | undefined) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c,
  )
