import type { CampusApp } from '../engine'
import type { Photo, Place, LinkRef } from '../data'
import { asset, searchKey } from '../data'
import { cmd, closeBtn } from './layout'
import { placeIcon, button, icon, text } from './icons'
const anchors: Record<string, string[]> = {
  southgate: ['南门（正门）', '东川路正门'],
  eastgate: ['大夏门（东门）'],
  westgate: ['光华门（西门）'],
  w544282891: ['图书馆主楼', '图书馆裙楼'],
  w288190690: ['艺术传播楼（艺术区）'],
  w288190691: ['艺术传播楼（传播区）'],
  w288194925: ['西排球场'],
  w288190701: ['办公大楼'],
  w287716153: ['教师之家宾馆'],
}
export function media(app: CampusApp, p: Place) {
  const keys = [p.name, ...(anchors[p.id] || []), ...p.aliases].map(searchKey)
  function match(x: Photo | LinkRef) {
    return x.matches.some(s => keys.includes(searchKey(s)))
  }
  return { photos: app.data.photos.filter(match), links: app.data.links.filter(match) }
}
const out = (url: string, title: string) =>
  '<a target="_blank" rel="noreferrer" href="' + text(url) + '">' + text(title) + '</a>'
export function figure(photo: Photo, n: number, total: number) {
  return `<div class="gallery">
   <button class="photo" data-do="view-photo" title="查看大图"><img src="${asset(photo.src)}" alt="${text(photo.title)}"></button>
   <div class="photo-count">${icon('Images', 15)} ${n + 1} / ${total}</div>
   ${total > 1 ? button('prev-photo', 'ChevronLeft', '上一张照片', 'photo-prev mini', 17) + button('next-photo', 'ChevronRight', '下一张照片', 'photo-next mini', 17) : ''}
  </div>
  <p class="caption">${out(photo.url, photo.title)} · ${text(photo.author)} · ${out(photo.licenseUrl, photo.license)}${photo.date ? ' · ' + photo.date.slice(0, 4) : ''}<br>${text(photo.changes)}</p>`
}
export function details(app: CampusApp, p: Place, i = 0) {
  const { photos, links } = media(app, p)
  let label: Record<string, string> = {
    exterior: '外观实拍',
    interior: '室内实景',
    area: '周边图文',
    reference: '相关资料',
  }
  let refs = links
    .slice(0, 3)
    .map(
      l =>
        '<a title="' +
        text(l.note) +
        '" href="' +
        text(l.url) +
        '" rel="noreferrer" target="_blank"><span>' +
        text(label[l.kind] || '相关资料') +
        '</span><b>' +
        text(l.title) +
        '</b>' +
        icon('ArrowUpRight', 15) +
        '</a>',
    )
    .join('')
  const actualHeight = p.profile === 'library' || p.profile === 'admin'
  return `
  <div class="section-head place-head">
    <span class="accent">${icon(placeIcon(p), 22)}</span>
    <div><small>${text(p.category)} · 闵行校区</small><h2>${text(p.name)}</h2></div>${closeBtn}
  </div>
  <div class="content place-copy">
    ${photos.length ? '<div id="images">' + figure(photos[i], i, photos.length) + '</div>' : ''}
    <p class="intro">${text(p.description)}</p>
    ${p.locationNote && p.description !== p.locationNote ? '<p class="location-note">' + icon('MapPin', 16) + text(p.locationNote) + '</p>' : ''}
    ${p.levels && p.category !== '校门' ? '<div class="facts"><div><small>楼层</small><strong>' + (p.basis?.includes('OSM') || p.profile === 'library' || p.profile === 'greenchem' ? '' : '约 ') + p.levels + ' 层</strong></div><div><small>' + (actualHeight ? '建筑高度' : '估算高度') + '</small><strong>' + p.height + ' 米</strong></div></div>' : ''}
    ${
      p.aliases.length
        ? '<div class="aliases">' +
          p.aliases
            .slice(0, 5)
            .map(a => '<span>' + text(a) + '</span>')
            .join('') +
          '</div>'
        : ''
    }
    ${refs ? '<div class="refs">' + refs + '</div>' : ''}
    <details><summary>模型与资料来源</summary><p>${text(p.shapeBasis)}${p.basis ? '。' + text(p.basis) : ''}。</p>
     ${p.source ? out(p.source, '查看位置或建筑资料') + ' ↗' : ''}
    </details>
  </div>
  <div class="place-actions">${cmd('near', 'Focus', '近看')}${p.node != null ? cmd('arrive', 'Footprints', '前往') + cmd('directions', 'Route', '路线', 'primary') : cmd('locate', 'LocateFixed', '定位', 'primary')}</div>`
}
