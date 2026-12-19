// Emits the six /og/<slug>.png source pages for the builds shelf items.
// Same approach as og-emit-daru.mjs / og-emit-afterhello.mjs: reuse make-og.mjs's CSS, screenshot via headless Chrome.
import { readFileSync, writeFileSync } from 'node:fs';
import { ctx, noLabel, TYPE_LABEL, STATUS_LABEL, mix } from './src/lib/site.mjs';
import { glyphSvg } from './src/lib/glyphs.mjs';
import { logoSvg } from './src/lib/mark.mjs';

const OUT = '/opt/data/profiles/itguy/cache/scratch/og';
const SLUGS = ['itguy', 'wegro', 'prospect-call-intelligence', 'prd-gtm', 'equity-analysis', 'ecommerce-automation'];

const src = readFileSync('scripts/make-og.mjs', 'utf8');
const start = src.indexOf('const CSS = `') + 'const CSS = `'.length;
const end = src.indexOf('`;\nconst page');
const cssTpl = src.slice(start, end);
const font = f => 'data:font/woff2;base64,' + readFileSync(`public/fonts/${f}`).toString('base64');
const CSS = new Function('font', 'return `' + cssTpl + '`')(font);

const page = (left, right) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="l">${left}</div><div class="r"><div class="objs">${right}</div><div class="plank"></div></div></body></html>`;
const brand = `<div class="brand">${logoSvg({ width: 300 })}</div>`;

for (const slug of SLUGS) {
  const it = ctx.items.find(i => i.slug === slug);
  if (!it) throw new Error(`${slug} not in registry`);
  const meta = [it.no != null ? noLabel(it.no) : null, TYPE_LABEL[it.type], STATUS_LABEL[it.status]].filter(Boolean).join(' · ');
  const h1 = /\S{13,}/.test(it.name) ? 'font-size:64px' : it.name.length > 12 ? 'font-size:82px' : '';
  const left = `<span class="meta">${meta}</span><h1 style="${h1}">${it.name}</h1><p>${it.oneLiner}</p>${brand}`;
  const [C, I] = it.colors;
  const right = it.type === 'experiment'
    ? `<div class="cart lift" style="background:${C};color:${I}"><div class="lb">${glyphSvg(it.slug, 54)}${it.name}</div><span style="font-family:M;font-size:18px">${noLabel(it.no)}</span></div>`
    : `<div class="dev lift" style="background:${C};color:${I}"><div class="s" style="background:${mix(C, '#1F4D3A', .55)};color:#7FE0B0">${glyphSvg(it.slug, 110)}</div><b>${it.name}</b></div>`;
  writeFileSync(`${OUT}/${slug}.html`, page(left, right));
  console.log('wrote', `${slug}.html`, '| oneLiner', it.oneLiner.length, 'chars');
}
