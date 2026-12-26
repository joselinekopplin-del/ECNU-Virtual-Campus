import { button as ib, icon, text, placeIcon } from './icons'
import type { Glyph } from './icons'
import { asset, formatTime, Q_NAMES, WEATHERS, SEASONS } from '../data'
import type { Settings, Place } from '../data'
export const MAIN = [
  ['w544282891', '图书馆', 'BookOpen'],
  ['southgate', '南门', 'Landmark'],
  ['westgate', '光华门', 'Landmark'],
  ['w288190693', '第一教学楼', 'School'],
  ['w288190697', '物理楼', 'Atom'],
  ['w535583343', '光学大楼', 'Microscope'],
  ['blossom', '樱花步道', 'Flower2'],
  ['w249854308', '东操场', 'Volleyball'],
] as const
export const PINS = [
  ['w544282891', '图书馆'],
  ['w288190693', '第一教学楼'],
  ['w249854308', '东操场'],
  ['w288190697', '物理楼'],
  ['w535583343', '光学大楼'],
  ['w288190701', '行政办公楼'],
  ['w288190702', '体育馆'],
  ['westgate', '光华门'],
  ['southgate', '南门'],
  ['w288190683', '第三教学楼'],
  ['w288194922', '河西公寓'],
  ['w287716143', '研究生公寓'],
  ['r3900454', '人文楼'],
  ['w249854310', '西操场'],
  ['w293675413', '夏雨厅'],
  ['w288190707', '冬月厅'],
  ['w288190703', '大学生活动中心'],
  ['w288194924', '秋实阁'],
  ['w1165002247', '绿色化学材料大楼'],
] as const
export const tourIds = [
  'southgate',
  'w288190701',
  'w544282891',
  'w288190697',
  'westgate',
  'w288190683',
  'w838958910',
  'w535583343',
  'w288190702',
  'w249854308',
  'w288190703',
  'blossom',
  'w293675413',
  'w288190693',
  'w544282891',
]
const dock: [string, Glyph, string][] = [
  ['orbit', 'Orbit', '俯瞰'],
  ['walk', 'Footprints', '步行'],
  ['fly', 'Plane', '飞行'],
  ['nav', 'Route', '导航'],
  ['tour', 'CirclePlay', '导览'],
]
const weatherGlyph: Glyph[] = ['Sun', 'CloudSun', 'Cloud', 'CloudRain', 'CloudFog']
const seasonGlyph: Glyph[] = ['Flower2', 'SunMedium', 'Leaf', 'Snowflake']
export const closeBtn = ib('close', 'X', '关闭', 'small', 19)
export const sectionHead = (s: string, glyph: Glyph) =>
  '<div class="section-head"><span class="accent">' +
  icon(glyph) +
  '</span><h2>' +
  s +
  '</h2>' +
  closeBtn +
  '</div>'
export function weatherPart(s: Settings) {
  let pic = weatherGlyph[WEATHERS.indexOf(s.weather)]
  const night = s.hour >= 18.7 || s.hour < 5.5
  if (night && pic === 'Sun') pic = 'Moon'
  return (
    '<span class="weather-icon ' +
    (night ? 'night' : '') +
    '">' +
    icon(pic, 21) +
    '</span><strong id="live-time">' +
    formatTime(s.hour) +
    '</strong><i></i><span id="climate">' +
    s.season +
    ' · ' +
    s.weather +
    '</span>' +
    icon('ChevronDown', 16)
  )
}
export const cmd = (id: string, ic: Glyph, s: string, cls = '') =>
  '<button class="cmd ' + cls + '" data-do="' + id + '">' + icon(ic, 18) + '<span>' + s + '</span></button>'
export function layout(s: Settings) {
  const links = MAIN.map(
    ([key, name, ic]) =>
      '<button class="landmark" data-go="' +
      key +
      '"><span>' +
      icon(ic, 18) +
      '</span>' +
      name +
      icon('ChevronRight', 15) +
      '</button>',
  ).join('')
  const pins = PINS.map(
    ([id, name]) =>
      '<button class="pin" data-go="' +
      id +
      '" data-pin="' +
      id +
      '" hidden><span>' +
      name +
      '</span><i></i></button>',
  ).join('')
  const modes = dock
    .map(
      ([id, glyph, label]) =>
        '<button class="mode" data-do="' +
        id +
        '" title="' +
        label +
        (id === 'nav' ? '路线' : id === 'tour' ? '校园' : '模式') +
        '">' +
        icon(glyph, 22) +
        '<span>' +
        label +
        '</span></button>',
    )
    .join('')
  return `
  <div class="screen-shade"></div>
  <div id="tags">${pins}
   <div id="startPin" class="pin route-pin start" hidden><span>起点</span><i></i></div>
   <div id="endPin" class="pin route-pin" hidden><span>终点</span><i></i></div>
  </div>
  <div id="peek" hidden></div>
  <header id="top-left">
   <button class="brand glass" data-do="home" title="回到校园全景" aria-label="华东师范大学闵行校区，回到校园全景">
    <img alt="" src="${asset('mark.svg')}"><span><b>华东师范大学<em>闵行校区</em></b><small>ECNU Virtual Campus</small></span>
   </button>
   <div class="search glass" role="search">
     ${ib('search', 'Search', '搜索校园', 'plain', 20)}
     <input id="search-input" type="search" enterkeyhint="search" autocomplete="off" placeholder="搜索建筑、学院或地标" aria-label="搜索建筑、学院或地标">
     <kbd>/</kbd>${ib('clear-search', 'X', '清除搜索', 'small', 17)}
     <section id="search-pop" class="popup glass" hidden></section>
   </div>
  </header>
  <section class="glass" id="quick">
    <button data-do="landmarks" class="land-title" aria-expanded="true">${icon('MapPinned', 19)}<b>校园地标</b>${icon('ChevronUp', 16)}</button>
    <div class="quick-list">${links}<button class="open-all" data-do="catalogue">${icon('Layers', 17)}全部地点${icon('ChevronRight', 16)}</button></div>
  </section>
  <div id="tools">
   <button class="glass" id="weather-open" data-do="weather" aria-label="时间、季节与天气">${weatherPart(s)}</button>
   ${ib('settings', 'Settings', '画质与设置', 'glass', 22)}
   ${ib('fullscreen', 'Maximize', '全屏', 'glass expand-screen', 20)}
  </div>
  <section id="panel" class="glass" hidden></section>
  <section id="options" class="glass" hidden></section>
  <div id="rail">
    <button id="compass" title="指向正北" data-do="north" class="glass" aria-label="指向正北">
      <svg viewBox="0 0 58 58" width="56" height="56" aria-hidden="true">
       <g id="north-arrow"><text x="29" y="11" font-size="10" font-weight="750" text-anchor="middle" fill="currentColor">N</text>
        <path d="M29 14l-5.2 16h10.4z" fill="#b32446"/><path d="M29 46l-5.2-16h10.4z" fill="#929496"/>
        <path d="M29 14l.1 16h5.1zM29 46l.1-16h5.1z" opacity=".13" fill="#201520"/>
        <path d="M7 30h4m36 0h4M29 50v3" stroke="#939494" stroke-width="1.6" stroke-linecap="round"/>
       </g>
      </svg>
    </button>
    <div class="stack glass">${ib('zoom-in', 'Plus', '放大', 'plain', 22)}${ib('zoom-out', 'Minus', '缩小', 'plain', 22)}</div>
    <div class="stack glass">${ib('home', 'Home', '校园全景', 'plain', 20)}${ib('top', 'Scan', '垂直俯视', 'plain', 20)}</div>
    ${ib('toggle-tags', 'MapPin', '显示或隐藏地标', 'glass', 20)}
  </div>
  <div id="minimap" class="glass">
    <canvas id="mini-map" aria-label="校园小地图，点击可快速定位"></canvas>
    <div class="map-act">${ib('enlarge-map', 'Expand', '展开小地图', 'mini', 15)}${ib('fold-map', 'ChevronDown', '收起小地图', 'mini', 16)}</div>
    <button data-do="fold-map" id="map-return">${icon('Map', 17)}小地图</button>
  </div>
  <div id="floor">
    <section id="tour-card" class="glass" hidden></section>
    <div id="instruction" hidden></div>
    <nav id="modes" class="glass" aria-label="校园探索方式">${modes}</nav>
  </div>
  <div id="credits">
   ${ib('help', 'HelpCircle', '操作与项目说明', 'glass', 21)}
   <div><div class="scale"><span id="scale-num"></span><i id="scale-line"></i></div>
   <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 贡献者</a></div>
  </div>
  <div id="hud" hidden></div>
  <div id="crosshair" hidden></div>
  <div id="sticks" hidden><div id="stick"><i></i></div><div id="flight-lift">${ib('ascend', 'ArrowUp', '向上飞行', 'glass')}${ib('descend', 'ArrowDown', '向下飞行', 'glass')}</div></div>
  <div id="snack" role="status" aria-live="polite" hidden></div>
  <dialog id="photo-view"><div id="light-content"></div>${ib('close-photo', 'X', '关闭照片', 'glass')}</dialog>
 `
}
export function results(list: Place[]) {
  return list
    .map(
      p =>
        '<button class="result" data-go="' +
        p.id +
        '"><span class="ri">' +
        icon(placeIcon(p), 18) +
        '</span><span><strong>' +
        text(p.name) +
        '</strong><small>' +
        text(p.category) +
        (p.aliases[0] && p.aliases[0] !== p.name ? ' · ' + text(p.aliases[0]) : '') +
        '</small></span>' +
        icon('ChevronRight', 17) +
        '</button>',
    )
    .join('')
}
export function weatherPanel(s: Settings) {
  const presets = [
    ['清晨', 6],
    ['上午', 9],
    ['正午', 12],
    ['下午', 15.5],
    ['黄昏', 18.42],
    ['夜晚', 21],
  ]
  return (
    sectionHead('环境', 'Sun') +
    `
 <div class="content environment">
  <h3>时间 <output id="time-display">${formatTime(s.hour)}</output></h3>
  <input id="hour" type="range" min="0" max="24" step="0.01" value="${s.hour}" aria-label="一天中的时间">
  <div class="ticks"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
  <div class="choice times">${presets.map(([label, num]) => '<button data-hour="' + num + '" class="' + (Math.abs(s.hour - Number(num)) < 0.02 ? 'chosen' : '') + '">' + label + '</button>').join('')}</div>
  <h3>季节</h3>
  <div class="choice seasons">${SEASONS.map((v, i) => '<button data-season="' + v + '" class="' + (v === s.season ? 'chosen' : '') + '">' + icon(seasonGlyph[i], 18) + v + '</button>').join('')}</div>
  <h3>天气</h3>
  <div class="choice weather">${WEATHERS.map((v, i) => '<button data-weather="' + v + '" class="' + (v === s.weather ? 'chosen' : '') + '">' + icon(weatherGlyph[i], 20) + v + '</button>').join('')}</div>
  ${cmd('reset-weather', 'RotateCcw', '恢复默认环境', 'text-button')}
 </div>`
  )
}
export function settingsPanel(s: Settings) {
  const toggles: [keyof Settings, string, Glyph][] = [
    ['dark', '深色界面', 'Moon'],
    ['labels', '地标名称', 'MapPin'],
    ['trees', '植被', 'Trees'],
    ['life', '行人与自行车', 'Bike'],
    ['shadows', '实时阴影', 'SunMedium'],
    ['map', '校园小地图', 'Map'],
    ['motion', '镜头过渡', 'Move3d'],
    ['showStats', '性能信息', 'AudioWaveform'],
  ]
  return (
    sectionHead('画质与设置', 'Settings2') +
    `
 <div class="content system">
 <h3>渲染画质</h3>
 <div class="choice quality">${Q_NAMES.map((q, i) => '<button data-quality="' + i + '" class="' + (s.quality === i ? 'chosen' : '') + '">' + q + '</button>').join('')}</div>
 <p class="quality-note">${['降低分辨率和远景细节，保留基础水面。', '保留动态水面和近景模型，适合触屏设备。', '细化树木、地面与桥梁，启用柔和阴影。', '增加树木细节、阴影分辨率和建筑周围的局部反射。'][s.quality]}</p>
 <h3>移动速度 <output id="speed-display">${s.speed.toFixed(1)}×</output></h3>
 <input id="movement-speed" type="range" min=".5" max="3" step=".1" value="${s.speed}" aria-label="移动速度">
 <div class="switch-list">${toggles.map(([k, v, g]) => '<button class="switch-row" data-pref="' + k + '" role="switch" aria-checked="' + s[k] + '">' + icon(g, 18) + '<span>' + v + '</span><i></i></button>').join('')}</div>
 ${cmd('help', 'HelpCircle', '操作与项目说明', 'text-button')}
 </div>`
  )
}
export function helpPanel() {
  return (
    sectionHead('操作与项目说明', 'HelpCircle') +
    `
 <div class="content help">
  <h3>俯瞰校园</h3><p>左键拖动旋转，右键拖动平移，滚轮缩放。单击建筑查看介绍，双击进一步靠近。按 <kbd>/</kbd> 搜索，按 <kbd>H</kbd> 返回全景。</p>
  <h3>步行和飞行</h3><p><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> 移动，按住 <kbd>Shift</kbd> 加速。点击场景锁定鼠标，按 <kbd>Esc</kbd> 释放。飞行时 <kbd>E</kbd> 上升、<kbd>Q</kbd> 下降，滚轮调速。</p>
  <h3>触控操作</h3><p>单指滑动改变朝向，双指平移或缩放。步行、飞行时用左侧摇杆移动，右侧拖动观察。</p>
  <h3>路线与导览</h3><p>导航连接已整理的公共道路和步道，起终点为附近的可达位置。自动导览时可按空格暂停，拖动场景即可接管视角。</p>
  <div class="rule"></div>
  <h3>ECNU Virtual Campus</h3><p>校区位置为上海市闵行区东川路 500 号。独立制作的三维重建项目，参考学校导览图、公开建筑资料和实景照片。楼高与细部多为近似值。门禁、施工和现场通行以学校通知为准。</p>
  <p>地理数据 © <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">OpenStreetMap 贡献者</a>，按 <a target="_blank" rel="noreferrer" href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a> 使用。<br>Contains modified Copernicus Sentinel data 2025.<br>表面素材来自 <a href="https://polyhaven.com/license" target="_blank" rel="noreferrer">Poly Haven · CC0</a>，图标来自 Lucide。照片作者及许可证见各建筑信息卡。</p>
  <a href="${asset('credits.html')}" target="_blank" rel="noreferrer">来源、开放数据与许可 ${icon('ArrowUpRight', 15)}</a>
 </div>`
  )
}
