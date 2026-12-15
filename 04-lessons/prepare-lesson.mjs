#!/usr/bin/env node
// Prepares a lesson's static files to live at its registry URL (e.g. lessons.ayebee.online/rentagpu/).
//
//   node 04-lessons/prepare-lesson.mjs <slug> <site-dir> [--old-base /image-generation/] [--backup <dir>] [--write]
//
// <site-dir> holds the lesson's files with index.html at its top. Without --write it only reports.
// With --write it keeps an untouched copy (in --backup <dir>, else <lessonHosting.backupDir>/<folder>-<time>/ when the
// lesson sits in the shared lessons folder, else <site-dir>.orig/; never inside the served folder) and then:
//   1. rewrites root-relative src/href/action/poster and CSS url() references from the old base path to the new one
//      (/app.js -> /rentagpu/app.js when the lesson used to sit at a host root; /image-generation/x -> /self-hosted-image-generation/x)
//   2. rewrites absolute links to the old address (https://rentagpu.ayebee.xyz/...) to the new one
//   3. adds the AyeBee bar to every HTML page that lacks it
//   4. on index.html: sets the canonical link, robots and title from the registry, and adds the product JSON-LD
//   5. writes ayebee.json (the passport) from the registry if the lesson has none
// What it cannot fix safely (root-relative paths built inside JavaScript) is listed for a human.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, cpSync, rmSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const KIT = resolve(here, '..');
const { load } = await import(join(KIT, '02-seo-routing', 'lib', 'registry.mjs'));
const { graphFor, metaFor } = await import(join(KIT, '02-seo-routing', 'lib', 'jsonld.mjs'));

const args = process.argv.slice(2);
const [slug, dirArg] = args.filter((a, i) => !a.startsWith('--') && !['--old-base', '--backup'].includes(args[i - 1]));
const WRITE = args.includes('--write');
const oldBaseArg = (i => (i >= 0 ? args[i + 1] : null))(args.indexOf('--old-base'));
const backupArg = (i => (i >= 0 ? args[i + 1] : null))(args.indexOf('--backup'));
if (!slug || !dirArg) { console.log('usage: prepare-lesson.mjs <slug> <site-dir> [--old-base /path/] [--write]'); process.exit(1); }

const ctx = load({ registryPath: join(KIT, 'registry.json'), configPath: join(KIT, '02-seo-routing', 'config.json') });
const it = ctx.items.find(i => i.slug === slug);
if (!it) { console.error(`No "${slug}" in registry.json`); process.exit(1); }
const dir = resolve(dirArg);
if (!existsSync(join(dir, 'index.html'))) { console.error(`${dir}/index.html not found: point at the folder that holds the lesson's index.html`); process.exit(1); }

const newUrl = it.url;
const newBase = new URL(newUrl).pathname;                          // /rentagpu/
const legacy = (it.legacyUrls || [])[0] || null;
const oldBase = oldBaseArg || (legacy ? new URL(legacy).pathname : '/'); // / or /image-generation/
const oldOrigin = legacy ? new URL(legacy).origin : null;
console.log(`${it.name}: ${legacy || '(new)'} -> ${newUrl}\n  base ${oldBase} -> ${newBase}\n  files ${dir}${WRITE ? '' : '   (report only; add --write)'}`);

const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(dir);
const text = files.filter(f => ['.html', '.htm', '.css', '.js', '.mjs', '.json', '.webmanifest', '.xml', '.txt'].includes(extname(f).toLowerCase()));

// root-relative "/x" (not "//x") inside attributes and CSS url()
const attrRe = /(\s(?:src|href|action|poster|data-src)\s*=\s*["'])(\/(?!\/)[^"']*)(["'])/gi;
const srcsetRe = /(\ssrcset\s*=\s*["'])([^"']*)(["'])/gi;
const cssRe = /(url\(\s*["']?)(\/(?!\/)[^)"']*)(["']?\s*\))/gi;
const jsRe = /(["'`])(\/(?!\/)[A-Za-z0-9_.\-][^"'`\s]*\.(?:js|css|json|png|jpe?g|webp|svg|gif|mp4|webm|woff2?)|\/api\/[^"'`\s]*)\1/g;
const rebase = p => {
  if (p === '/' && new URL(newUrl).host === ctx.hosts.lessons) return p;   // the Lessons home: a real page
  if (p.startsWith(newBase)) return p;                         // already right
  if (oldBase !== '/' && p.startsWith(oldBase)) return newBase + p.slice(oldBase.length);
  if (oldBase !== '/' && p === oldBase.replace(/\/$/, '')) return newBase;
  if (oldBase === '/') return newBase + p.slice(1);            // the lesson used to own the whole host
  return null;                                                  // points elsewhere on the old host: report it
};

const changes = { rebased: 0, absolute: 0, bar: 0, head: [], manual: [] };
// lessons load the bar from their own host (same file, aliased by nginx), so they make no cross-site request
const barSrc = new URL(newUrl).host === ctx.hosts.lessons ? `https://${ctx.hosts.lessons}/bar.js` : 'https://ayebee.online/bar.js';
const barTag = `<script src="${barSrc}" data-slug="${it.slug}" defer></script>`;
const outputs = new Map();
for (const f of text) {
  let s = readFileSync(f, 'utf8'); const orig = s; const ext = extname(f).toLowerCase(); const rel = f.slice(dir.length);
  if (['.html', '.htm'].includes(ext)) {
    s = s.replace(attrRe, (m, a, p, b) => { const r = rebase(p); if (r == null) { changes.manual.push(`${rel}: ${p} (outside the old base)`); return m; } if (r !== p) changes.rebased++; return a + r + b; });
    s = s.replace(srcsetRe, (m, a, list, b) => a + list.split(',').map(part => part.replace(/^(\s*)(\/(?!\/)\S+)/, (x, sp, p) => { const r = rebase(p); if (r && r !== p) { changes.rebased++; return sp + r; } return x; })).join(',') + b);
  }
  if (['.html', '.htm', '.css'].includes(ext)) s = s.replace(cssRe, (m, a, p, b) => { const r = rebase(p); if (r && r !== p) { changes.rebased++; return a + r + b; } return m; });
  if (oldOrigin) {
    const absRe = new RegExp((oldOrigin + (oldBase === '/' ? '/' : oldBase)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    s = s.replace(absRe, () => { changes.absolute++; return newUrl; });
  }
  if (['.js', '.mjs'].includes(ext) || ['.html', '.htm'].includes(ext)) {
    const scriptText = ['.html', '.htm'].includes(ext) ? [...s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join('\n') : s;
    for (const m of scriptText.matchAll(jsRe)) if (!m[2].startsWith(newBase)) changes.manual.push(`${rel}: JavaScript uses "${m[2]}" (make it relative or prefix ${newBase})`);
  }
  if (['.html', '.htm'].includes(ext) && /<\/body>/i.test(s) && !s.includes('ayebee.online/bar.js')) { s = s.replace(/<\/body>/i, `${barTag}\n</body>`); changes.bar++; }
  if (s !== orig) outputs.set(f, s);
}

// index.html head: canonical, robots, title, JSON-LD
{
  const f = join(dir, 'index.html');
  let s = outputs.get(f) ?? readFileSync(f, 'utf8');
  const meta = metaFor(ctx, { kind: 'product', slug });
  const graph = JSON.stringify(graphFor(ctx, { kind: 'product', slug })).replace(/</g, '\\u003c');
  const esc = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  s = s.replace(/<link[^>]+rel=["']canonical["'][^>]*>\s*/gi, '').replace(/<meta[^>]+name=["']robots["'][^>]*>\s*/gi, '')
       .replace(/<script[^>]+application\/ld\+json[^>]*data-ayebee[^>]*>[\s\S]*?<\/script>\s*/gi, '');
  if (/<title>[\s\S]*?<\/title>/i.test(s)) s = s.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(meta.title)}</title>`);
  else s = s.replace(/<head[^>]*>/i, m => `${m}\n<title>${esc(meta.title)}</title>`);
  s = s.replace(/<\/head>/i, `<link rel="canonical" href="${newUrl}">\n<meta name="robots" content="${meta.robots}">\n<script type="application/ld+json" data-ayebee>${graph}</script>\n</head>`);
  changes.head.push(`title "${meta.title}"`, `canonical ${newUrl}`, `robots ${meta.robots}`, 'product JSON-LD');
  outputs.set(f, s);
}

// passport
const passportPath = join(dir, 'ayebee.json');
let passportNote = 'already present';
if (!existsSync(passportPath)) {
  const stub = join(KIT, '02-seo-routing', 'out', 'passports', `${slug}.ayebee.json`);
  if (existsSync(stub)) { outputs.set(passportPath, readFileSync(stub, 'utf8')); passportNote = 'written from the registry stub (fill its nulls: summary, covers, facts)'; }
  else passportNote = 'missing: run 02-seo-routing/build.mjs first to make the stub';
}

console.log(`\n  root-relative paths rebased: ${changes.rebased}\n  old absolute URLs rewritten: ${changes.absolute}\n  AyeBee bar added to: ${changes.bar} page(s)\n  index.html head: ${changes.head.join(', ')}\n  passport: ${passportNote}`);
const manual = [...new Set(changes.manual)];
if (manual.length) console.log(`\n  CHECK BY HAND (${manual.length}):\n` + manual.slice(0, 40).map(m => '   - ' + m).join('\n'));
if (WRITE) {
  const LH = ctx.cfg.lessonHosting || {};
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
  const inShared = LH.dir && (dir + '/').startsWith(LH.dir.replace(/\/$/, '') + '/');
  const backup = backupArg ? resolve(backupArg) : inShared && LH.backupDir ? join(LH.backupDir, `${dir.split('/').pop()}-${stamp}`) : dir.replace(/\/$/, '') + '.orig';
  if (!existsSync(backup)) cpSync(dir, backup, { recursive: true });
  for (const [f, s] of outputs) writeFileSync(f, s);
  console.log(`\n  Written ${outputs.size} file(s). Untouched copy: ${backup}`);
} else console.log('\n  Report only. Re-run with --write.');
