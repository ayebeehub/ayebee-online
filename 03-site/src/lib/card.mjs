// The "Taken off the shelf" card, as an HTML string. Used by the build (first render of the side card)
// and by the shelf island in the browser, so both always match.
import { glyphSvg } from './glyphs.mjs';
import { mix } from './colors.mjs';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function shot(d) {
  // card art first (an illustration per thing, src/lib/card-art.mjs), then a real image (episode thumbnails), then the glyph
  if (d.art) return `<div class="shot art"><img src="${esc(d.art)}" alt="${esc(d.artAlt || d.name + ', illustration')}" loading="lazy" decoding="async"></div>`;
  if (d.shot) return `<div class="shot"><img src="${esc(d.shot)}" alt="${esc(d.name)}, ${d.type === 'Talk' ? 'thumbnail' : 'screenshot'}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`;
  const bg = d.color ? mix(d.color, '#FBFAF7', 0.82) : '#E9E5DE';
  return `<div class="shot" style="background:${bg};color:${d.color || '#8C867C'}">${glyphSvg(d.glyph || d.slug, 64)}</div>`;
}

function actions(d, sheet) {
  const ext = ' target="_blank" rel="noopener noreferrer"';
  const notes = `<a class="btn${d.notesOnly ? ' btn-solid' : ''}${sheet && d.notesOnly ? ' btn-lg' : ''}" href="${esc(d.notes)}">The notes</a>`;
  // notes-only things have no separate app: the page is the thing, so it is the only button.
  if (d.notesOnly) return sheet
    ? `<div class="pair">${notes}<button type="button" class="btn" data-putback>Put it back</button></div>`
    : `<div class="acts">${notes}</div>`;
  const primary = d.live && d.open
    ? `<a class="btn btn-solid${sheet ? ' btn-lg' : ''}" href="${esc(d.open)}"${ext}>${esc(d.openLabel || 'Open it')} ↗</a>`
    : `<a class="btn btn-solid${sheet ? ' btn-lg' : ''}" href="${esc(d.notes)}#waitlist">Tell me when it ships</a>`;
  if (!sheet) return `<div class="acts">${primary}${notes}</div>`;
  return `${primary}<div class="pair">${notes}<button type="button" class="btn" data-putback>Put it back</button></div>`;
}

export function cardHtml(d) {
  const strip = d.live && d.color ? `<div class="strip" style="background:${d.color}"></div>` : '<div class="strip dashed"></div>';
  const meta = `<div class="row2"><span>${esc(d.no) || '&nbsp;'}</span><span>${esc(d.type)} · ${esc(d.status)}</span></div>`;
  const why = d.why ? `<p class="why">Why I built it: ${esc(d.why)}</p>` : '';
  return `<div class="card">${strip}<div class="body">
<p class="eyebrow">${d.live ? 'Taken off the shelf' : 'Still on the workbench'}</p>${meta}
<h2${/\S{13,}/.test(d.name) ? ' class="long"' : ''}>${esc(d.name)}</h2><p class="desc">${esc(d.desc)}</p>${shot(d)}${why}${actions(d, false)}</div></div>`;
}

export function sheetHtml(d) {
  const spineStyle = d.live && d.color ? `background:${d.color};color:${d.ink || '#FFF'}` : 'border:2px dashed #8C867C;color:#5A554D';
  const why = d.why ? `<p class="why" style="margin:0;font-size:14px;color:#5A554D">Why I built it: ${esc(d.why)}</p>` : '';
  return `<button type="button" class="grip" data-putback aria-label="Put it back"></button>
<div class="top"><span class="mini-spine" aria-hidden="true" style="${spineStyle}"><span>${esc(d.name.length > 18 ? d.name.slice(0, 17) + '…' : d.name)}</span></span>
<div style="display:flex;flex-direction:column;gap:6px;min-width:0"><p class="eyebrow" style="font-size:11px">${d.live ? 'Taken off the shelf' : 'Still on the workbench'}</p>
<p class="meta" style="margin:0;font-size:12px">${[d.no, d.type, d.status].filter(Boolean).map(esc).join(' · ')}</p>
<h2 id="sheet-title">${esc(d.name)}</h2></div></div>
<div class="stack"><p style="margin:0;font-size:16px;line-height:1.45;color:#3B3833">${esc(d.desc)}</p>${shot(d)}${why}${actions(d, true)}
<p class="hint">Swipe down to put it back</p></div>`;
}
