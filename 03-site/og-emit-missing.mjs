// Emits the four missing /og share cards (lessons whose slugs were renamed or adopted after their card was drawn).
// Same approach as og-emit-builds.mjs: reuse make-og.mjs's own CSS and spine markup, screenshot via headless Chrome.
import { readFileSync, writeFileSync } from 'node:fs';
import { ctx, noLabel, TYPE_LABEL, STATUS_LABEL } from './src/lib/site.mjs';
import { glyphSvg } from './src/lib/glyphs.mjs';
import { logoSvg } from './src/lib/mark.mjs';

const OUT = '/opt/data/profiles/itguy/cache/scratch/og';
const SLUGS = ['advanced-agentic', 'ai-agents-short-primer', 'browser-fingerprinting', 'personal-finance-explained'];

const src = readFileSync('scripts/make-og.mjs', 'utf8');
const start = src.indexOf('const CSS = `') + 'const CSS = `'.length;
const end = src.indexOf('`;\nconst page');
const cssTpl = src.slice(start, end);
const font = f => 'data:font/woff2;base64,' + readFileSync(`public/fonts/${f}`).toString('base64');
const CSS = new Function('font', 'return `' + cssTpl + '`')(font);

const page = (left, right) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="l">${left}</div><div class="r"><div class="objs">${right}</div><div class="plank"></div></div></body></html>`;
const brand = `<div class="brand">${logoSvg({ width: 300 })}</div>`;
const spine = (it, lift, w = 92, h = 400) => {
  const lv = it.status === 'live' && it.colors;
  const st = lv ? `background:${it.colors[0]};color:${it.colors[1]}` : '';
  return `<div class="spine ${lv ? '' : 'dash'} ${lift ? 'lift' : ''}" style="width:${w}px;height:${h}px;${st}"><span class="n">${it.no != null ? noLabel(it.no) : (lv ? '' : 'Soon')}</span><span class="t">${it.spineName || it.name}</span>${glyphSvg(it.slug, 32)}</div>`;
};

for (const slug of SLUGS) {
  const it = ctx.items.find(i => i.slug === slug);
  if (!it) throw new Error(`${slug} not in registry`);
  const meta = [it.no != null ? noLabel(it.no) : null, TYPE_LABEL[it.type], STATUS_LABEL[it.status]].filter(Boolean).join(' · ');
  const h1 = /\S{13,}/.test(it.name) ? 'font-size:64px' : it.name.length > 12 ? 'font-size:82px' : '';
  const left = `<span class="meta">${meta}</span><h1 style="${h1}">${it.name}</h1><p>${it.oneLiner}</p>${brand}`;
  const box = it.box ? ctx.boxes.find(b => b.slug === it.box) : null;
  const mates = box ? box.items : [it];
  const right = mates.slice(0, 3).map(m => spine(m, m.slug === it.slug)).join('');
  writeFileSync(`${OUT}/${slug}.html`, page(left, right));
  console.log('wrote', slug, '| box:', box ? box.slug : 'none', '| mates:', mates.length);
}
