// Emits the /og/daru.png source page by reusing make-og.mjs's own CSS and card layout.
// Playwright is not installed in this workspace, so the screenshot is taken separately via CDP.
import { readFileSync, writeFileSync } from 'node:fs';
import { ctx, noLabel, TYPE_LABEL, STATUS_LABEL, mix } from './src/lib/site.mjs';
import { glyphSvg } from './src/lib/glyphs.mjs';
import { logoSvg } from './src/lib/mark.mjs';

const src = readFileSync('scripts/make-og.mjs', 'utf8');
const start = src.indexOf('const CSS = `') + 'const CSS = `'.length;
const end = src.indexOf('`;\nconst page');
const cssTpl = src.slice(start, end);
const font = f => 'data:font/woff2;base64,' + readFileSync(`public/fonts/${f}`).toString('base64');
const CSS = new Function('font', 'return `' + cssTpl + '`')(font);

const page = (left, right) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="l">${left}</div><div class="r"><div class="objs">${right}</div><div class="plank"></div></div></body></html>`;
const brand = `<div class="brand">${logoSvg({ width: 300 })}</div>`;

const it = ctx.items.find(i => i.slug === 'daru');
if (!it) throw new Error('daru not in registry');
const meta = [it.no != null ? noLabel(it.no) : null, TYPE_LABEL[it.type], STATUS_LABEL[it.status]].filter(Boolean).join(' · ');
const left = `<span class="meta">${meta}</span><h1 style="${/\S{13,}/.test(it.name) ? 'font-size:64px' : it.name.length > 12 ? 'font-size:82px' : ''}">${it.name}</h1><p>${it.oneLiner}</p>${brand}`;
const lv = it.status === 'live' && it.colors;
const right = `<div class="dev lift ${lv ? '' : 'dash'}" style="${lv ? `background:${it.colors[0]};color:${it.colors[1]}` : ''}"><div class="s" style="background:${lv ? mix(it.colors[0], '#1F4D3A', .55) : 'transparent'};color:${lv ? '#7FE0B0' : '#8C867C'}">${glyphSvg(it.slug, 110)}</div><b>${it.name}</b></div>`;
writeFileSync('/opt/data/profiles/itguy/cache/scratch/daru-og.html', page(left, right));
console.log('wrote /opt/data/profiles/itguy/cache/scratch/daru-og.html');
