#!/usr/bin/env node
// Small helpers for the launch scripts, so the shell never has to quote JavaScript.
//   node kit.mjs facts <slug>      -> "<new url> <old url or ->"
//   node kit.mjs cutover <slug>    -> sets config.json cutover.<slug> = true (and the ImaGen host fallback)
//   node kit.mjs log <slug> <text> -> adds a dated ship-log entry unless one with the same text exists
//   node kit.mjs launch <slug>     -> sets launched (once) and logs "Shipped as No. 00X." (lessons adopted already live)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, slug, ...rest] = process.argv.slice(2);
const reg = JSON.parse(readFileSync(join(KIT, 'registry.json'), 'utf8'));
if (cmd === 'open') {
  // launch day: one site-wide log entry
  const p = join(KIT, '03-site', 'data', 'log.json');
  const l = JSON.parse(readFileSync(p, 'utf8'));
  const d = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const live = reg.items.filter(i => i.status === 'live' && i.type !== 'talk').length;
  const text = `AyeBee Online opens: ${live} things on the shelf, every one of them finished, which is more than my bookshelf at home can say.`;
  if (!l.entries.some(e => !e.slug && /^AyeBee Online opens/.test(e.text))) l.entries.push({ date: d, text });
  writeFileSync(p, JSON.stringify(l, null, 2) + '\n');
  console.log(`log: ${d} ${text}`);
  process.exit(0);
}
const it = reg.items.find(i => i.slug === slug);
if (!it) { console.error(`no "${slug}" in registry.json`); process.exit(1); }
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
if (cmd === 'facts') {
  const old = (it.legacyUrls || [])[0] || '-';
  const u = old === '-' ? null : new URL(old);
  console.log([it.url, old, u ? u.host : '-', u ? u.pathname : '/'].join(' '));
} else if (cmd === 'cutover') {
  const p = join(KIT, '02-seo-routing', 'config.json');
  const c = JSON.parse(readFileSync(p, 'utf8'));
  c.cutover[slug] = true;
  if (slug === 'imagen') for (const f of c.legacyHostFallbacks || []) if (f.host === 'lessons.ayebee.xyz') f.enabled = true;
  writeFileSync(p, JSON.stringify(c, null, 2) + '\n');
  console.log(`cutover.${slug} = true`);
  // first day on ayebee.online counts as its launch: set the date once, and log it as shipped
  if (!it.launched) {
    it.launched = today;
    writeFileSync(join(KIT, 'registry.json'), JSON.stringify(reg, null, 2) + '\n');
    const lp = join(KIT, '03-site', 'data', 'log.json');
    const l = JSON.parse(readFileSync(lp, 'utf8'));
    const text = it.no != null ? `Shipped as No. ${String(it.no).padStart(3, '0')}.` : 'Shipped.';
    if (!l.entries.some(e => e.slug === slug && /^Shipped/.test(e.text))) l.entries.push({ date: today, slug, text });
    writeFileSync(lp, JSON.stringify(l, null, 2) + '\n');
    console.log(`launched = ${today}; log: ${text}`);
  }
} else if (cmd === 'launch') {
  if (it.launched) { console.log(`${slug}: launched already ${it.launched}`); process.exit(0); }
  it.launched = today;
  writeFileSync(join(KIT, 'registry.json'), JSON.stringify(reg, null, 2) + '\n');
  const lp = join(KIT, '03-site', 'data', 'log.json');
  const l = JSON.parse(readFileSync(lp, 'utf8'));
  const text = it.no != null ? `Shipped as No. ${String(it.no).padStart(3, '0')}.` : 'Shipped.';
  if (!l.entries.some(e => e.slug === slug && /^Shipped/.test(e.text))) l.entries.push({ date: today, slug, text });
  writeFileSync(lp, JSON.stringify(l, null, 2) + '\n');
  console.log(`${slug}: launched = ${today}; log: ${text}`);
} else if (cmd === 'log') {
  const text = rest.join(' ');
  const p = join(KIT, '03-site', 'data', 'log.json');
  const l = JSON.parse(readFileSync(p, 'utf8'));
  if (!l.entries.some(e => e.slug === slug && e.text === text)) l.entries.push({ date: today, slug, text });
  writeFileSync(p, JSON.stringify(l, null, 2) + '\n');
  console.log(`log: ${today} ${slug}: ${text}`);
} else { console.error('commands: facts | cutover | launch | log | open'); process.exit(1); }
