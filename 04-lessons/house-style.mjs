#!/usr/bin/env node
// Brings a lesson's own pages in line with the AyeBee Lessons house style, before prepare-lesson.mjs runs.
//
//   node 04-lessons/house-style.mjs <site-dir>                       # report only
//   node 04-lessons/house-style.mjs <site-dir> --write
//   node 04-lessons/house-style.mjs <site-dir> --replace "old text=>new text" [--replace ...] --write
//
// What it does, in every .html file:
//   1. brand names: "AyeBee Learning" -> "AyeBee Lessons", "Learning Lab" -> "Lessons" (the series is AyeBee Lessons)
//   2. any --replace pairs (exact text; each one must match at least once or it is listed for a human)
//   3. on index.html only: adds the standard footer (Elsewhere / Connect / copyright) if the page has none,
//      detected by the absence of a link to agnishwarbanerjee.info
// It never touches scripts' logic, storage keys or the lesson's content beyond the exact strings above.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const dir = resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--replace') || '');
if (!existsSync(join(dir, 'index.html'))) { console.error('usage: house-style.mjs <site-dir with index.html> [--replace "a=>b"] [--write]'); process.exit(1); }
const pairs = [['AyeBee Learning', 'AyeBee Lessons'], ['Learning Lab', 'Lessons']];
const custom = [];
args.forEach((a, i) => { if (a === '--replace') { const [f, t = ''] = String(args[i + 1]).split('=>'); custom.push([f, t]); } });

const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(dir);
const html = files.filter(f => ['.html', '.htm'].includes(extname(f).toLowerCase()));
const count = new Map([...pairs, ...custom].map(([f]) => [f, 0]));
const out = new Map();
for (const f of html) {
  let s = readFileSync(f, 'utf8'); const orig = s;
  for (const [from, to] of [...pairs, ...custom]) {
    const n = s.split(from).length - 1;
    if (n) { count.set(from, count.get(from) + n); s = s.split(from).join(to); }
  }
  if (s !== orig) out.set(f, s);
}
const here = dirname(fileURLToPath(import.meta.url));
const idx = join(dir, 'index.html');
let footer = 'present';
{
  const s = out.get(idx) ?? readFileSync(idx, 'utf8');
  if (!/agnishwarbanerjee\.info/i.test(s) && !s.includes('<!-- ayebee:footer -->')) {
    const snip = readFileSync(join(here, 'snippets', 'lesson-footer.html'), 'utf8').replace(/\{\{year\}\}/g, String(new Date().getFullYear()));
    out.set(idx, s.replace(/<\/body>/i, `${snip}\n</body>`)); footer = 'added';
  }
}
console.log(`house style: ${dir}${WRITE ? '' : '   (report only; add --write)'}`);
for (const [from, n] of count) console.log(`  ${n ? 'replaced' : 'not found'}  ${n}x  "${from}"`);
console.log(`  footer: ${footer}`);
const missing = custom.filter(([f]) => !count.get(f)).map(([f]) => f);
if (missing.length) console.log(`\n  CHECK BY HAND: these --replace strings were not found (the page wording differs):\n${missing.map(m => '   - ' + m).join('\n')}`);
if (WRITE) { for (const [f, s] of out) writeFileSync(f, s); console.log(`  written ${out.size} file(s)`); }
