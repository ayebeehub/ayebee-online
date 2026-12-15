#!/usr/bin/env node
// Screenshots the built site (03-site/release/) for AB's approval: homepage, the thing's slug page and the Lessons
// home, each at desktop (1440) and mobile (390). Nothing is deployed; the pages are served from release/ locally.
//
//   node 04-lessons/preview-shots.mjs <slug> <out-dir>
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve, extname, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [slug, outArg] = process.argv.slice(2);
if (!slug || !outArg) { console.error('usage: preview-shots.mjs <slug> <out-dir>'); process.exit(1); }
const out = resolve(outArg); mkdirSync(out, { recursive: true });
const SITES = join(KIT, '03-site', 'release', 'sites');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
const serve = root => createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(root, p);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f) && existsSync(f + '.html')) f += '.html';
  if (!existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const apex = serve(join(SITES, 'ayebee.online')), lessons = serve(join(SITES, 'lessons.ayebee.online'));
const [pa, pl] = [await listen(apex), await listen(lessons)];
const { chromium } = createRequire(join(KIT, '03-site', 'package.json'))('playwright');
const b = await chromium.launch();
const shots = [];
try {
  for (const [name, url] of [['home', `http://127.0.0.1:${pa}/`], ['slug-page', `http://127.0.0.1:${pa}/make/${slug}/`], ['lessons-home', `http://127.0.0.1:${pl}/`]]) {
    for (const [vw, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: vw === 'mobile' ? 2 : 1 });
      await p.goto(url, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {});
      const file = join(out, `${name}-${vw}.png`);
      await p.screenshot({ path: file, fullPage: name === 'slug-page' });
      shots.push(file); await p.close();
    }
  }
} finally { await b.close(); apex.close(); lessons.close(); }
console.log(shots.join('\n'));
