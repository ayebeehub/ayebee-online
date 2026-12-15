// Renders share cards (public/og/*.png, 1200x630). Icons and favicons come from the logo kit (public/, final artwork)
// from the registry with Playwright. Run after changing names, colours or adding a thing:
//   npm run og
// Needs Playwright with Chromium (pre-installed on the build box; on the VPS: npx playwright install chromium).
// The PNGs are committed, so the normal site build does not need Playwright.
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { ctx, noLabel, TYPE_LABEL, STATUS_LABEL, mix } from '../src/lib/site.mjs';
import { glyphSvg } from '../src/lib/glyphs.mjs';
import { logoSvg } from '../src/lib/mark.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const font = f => 'data:font/woff2;base64,' + readFileSync(resolve('public/fonts', f)).toString('base64');
const CSS = `
@font-face{font-family:B;font-weight:800;src:url(${font('bricolage-800.woff2')})}
@font-face{font-family:B;font-weight:600;src:url(${font('bricolage-600.woff2')})}
@font-face{font-family:M;font-weight:400;src:url(${font('dmmono-400.woff2')})}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#E4E1DB;color:#22201C;font-family:B,sans-serif;overflow:hidden;position:relative}
.l{position:absolute;left:72px;top:64px;right:520px;bottom:64px;display:flex;flex-direction:column}
.meta{font-family:M;font-size:22px;color:#5A554D;letter-spacing:.04em;text-transform:uppercase}
h1{font-weight:800;font-size:96px;line-height:.92;letter-spacing:-.045em;margin-top:22px}
p{font-weight:600;font-size:30px;line-height:1.3;color:#3B3833;margin-top:22px}
.brand{margin-top:auto;display:flex;align-items:center;gap:14px;font-weight:800;font-size:30px;letter-spacing:-.02em}
.r{position:absolute;right:0;top:0;bottom:0;width:500px;background:#D9D4CB;box-shadow:inset 6px 0 14px rgba(40,30,20,.12);display:flex;flex-direction:column;justify-content:flex-end}
.objs{display:flex;align-items:flex-end;justify-content:center;gap:22px;padding:0 40px}
.plank{height:28px;background:#9C6A43}
.spine{border-radius:6px 6px 3px 3px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:20px 0 18px;box-shadow:0 8px 14px -8px rgba(40,30,20,.5)}
.spine .t{writing-mode:vertical-rl;transform:rotate(180deg);font-weight:800;font-size:30px;white-space:nowrap}
.spine .n{font-family:M;font-size:15px}
.lift{transform:translateY(-44px) rotate(-5deg);box-shadow:0 36px 40px -18px rgba(40,30,20,.6)}
.dash{border:3px dashed #8C867C;color:#5A554D;background:rgba(228,225,219,.6)}
.box{width:290px;height:400px;background:#C9A97E;border-radius:8px;display:flex;flex-direction:column;overflow:hidden}
.box .lb{height:78px;display:flex;align-items:center;gap:12px;padding:0 18px;font-weight:800;font-size:25px}
.box .w{margin:18px;flex:1;background:#2E2923;border-radius:8px;box-shadow:inset 0 8px 16px rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;gap:8px;padding:16px 16px 0}
.dev{width:300px;height:384px;border-radius:38px;padding:24px;display:flex;flex-direction:column;gap:18px}
.dev .s{flex:1;border-radius:16px;display:flex;align-items:center;justify-content:center}
.dev b{font-weight:800;font-size:30px}
.cart{width:300px;height:314px;border-radius:16px 16px 38px 38px;padding:24px;display:flex;flex-direction:column;justify-content:space-between}
.cart .lb{height:130px;border-radius:10px;background:rgba(255,255,255,.88);color:#22201C;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-weight:800;font-size:32px}
`;
const page = (left, right) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="l">${left}</div><div class="r"><div class="objs">${right}</div><div class="plank"></div></div></body></html>`;
const brand = `<div class="brand">${logoSvg({ width: 300 })}</div>`;
const spine = (it, lift, w = 92, h = 400) => {
  const lv = it.status === 'live' && it.colors;
  const st = lv ? `background:${it.colors[0]};color:${it.colors[1]}` : '';
  return `<div class="spine ${lv ? '' : 'dash'} ${lift ? 'lift' : ''}" style="width:${w}px;height:${h}px;${st}"><span class="n">${it.no != null ? noLabel(it.no) : (lv ? '' : 'Soon')}</span><span class="t">${it.spineName || it.name}</span>${glyphSvg(it.slug, 32)}</div>`;
};
const boxObj = b => `<div class="box lift" style="transform:translateY(-30px)"><div class="lb" style="background:${b.color};color:${b.labelInk}">${glyphSvg('box-' + b.slug, 36)}${b.name}</div><div class="w">${b.items.map((it, i) => it.status === 'live' && it.colors ? `<span style="width:38px;height:${[170, 150, 162][i % 3]}px;background:${it.colors[0]};border-radius:4px 4px 0 0"></span>` : `<span style="width:38px;height:${[170, 150, 162][i % 3]}px;border:3px dashed #8C867C;border-bottom:none;border-radius:4px 4px 0 0"></span>`).join('')}</div></div>`;

const cards = [];
cards.push(['default', page(`<span class="meta">ayebee.online</span><h1>Things I make, on one shelf.</h1><p>Lessons, tools, experiments and talks, built in Bengaluru and self-hosted.</p>${brand}`,
  ctx.ordered.filter(i => i.type === 'lesson').slice(0, 4).map((it, i) => spine(it, i === 1, 78, [360, 400, 340, 380][i])).join(''))]);
cards.push(['lessons', page(`<span class="meta">lessons.ayebee.online</span><h1>AyeBee Lessons</h1><p>Interactive guides, each one teaching a single topic properly.</p>${brand}`,
  ctx.ordered.filter(i => i.type === 'lesson').slice(0, 4).map((it, i) => spine(it, i === 0, 78, [400, 360, 380, 340][i])).join(''))]);
for (const it of ctx.items) {
  const meta = [it.no != null ? noLabel(it.no) : null, TYPE_LABEL[it.type], STATUS_LABEL[it.status]].filter(Boolean).join(' · ');
  const left = `<span class="meta">${meta}</span><h1 style="${/\S{13,}/.test(it.name) ? 'font-size:64px' : it.name.length > 12 ? 'font-size:82px' : ''}">${it.name}</h1><p>${it.oneLiner}</p>${brand}`;
  let right;
  const lv = it.status === 'live' && it.colors;
  if (it.type === 'lesson') {
    const box = it.box ? ctx.boxes.find(b => b.slug === it.box) : null;
    const mates = box ? box.items : [it];
    right = mates.slice(0, 3).map(m => spine(m, m.slug === it.slug)).join('');
  } else if (it.type === 'tool') {
    right = `<div class="dev lift ${lv ? '' : 'dash'}" style="${lv ? `background:${it.colors[0]};color:${it.colors[1]}` : ''}"><div class="s" style="background:${lv ? mix(it.colors[0], '#1F4D3A', .55) : 'transparent'};color:${lv ? '#7FE0B0' : '#8C867C'}">${glyphSvg(it.slug, 110)}</div><b>${it.name}</b></div>`;
  } else if (it.type === 'experiment') {
    right = `<div class="cart lift" style="background:${it.colors[0]};color:${it.colors[1]}"><div class="lb">${glyphSvg(it.slug, 54)}${it.name}</div><span style="font-family:M;font-size:18px">${noLabel(it.no)}</span></div>`;
  } else {
    right = `<div class="dev lift" style="background:#3A3632;color:#F2EFE8;height:300px;width:380px;border-radius:20px"><div class="s" style="background:#1A1816;color:#F2EFE8">${glyphSvg('ayebee-talks', 100)}</div><b>AyeBee Talks</b></div>`;
  }
  cards.push([it.slug, page(left, right)]);
}
for (const b of ctx.boxes) {
  cards.push([`box-${b.slug}`, page(`<span class="meta">Box set · ${b.items.filter(i => i.status === 'live').length} live</span><h1>${b.name}</h1><p>${b.blurb || ''}</p>${brand}`, boxObj(b))]);
}

mkdirSync('public/og', { recursive: true });
mkdirSync('public/brand', { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, html] of cards) {
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `public/og/${name}.png` });
}
await browser.close();
console.log(`og: ${cards.length} share cards in public/og/`);
