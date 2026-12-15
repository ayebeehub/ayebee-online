#!/usr/bin/env node
// Writes the approval packet for a staged lesson: APPROVAL.md (full) and TELEGRAM.txt (short, under 4000 chars)
// in <ship-dir>, from the registry record, the notes file, the ingest report and prepare-lesson's output.
//   node 04-lessons/approval-packet.mjs <slug> <ship-dir>
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [slug, shipArg] = process.argv.slice(2);
const ship = resolve(shipArg);
const reg = JSON.parse(readFileSync(join(KIT, 'registry.json'), 'utf8'));
const it = reg.items.find(i => i.slug === slug);
if (!it) { console.error(`no ${slug} in registry`); process.exit(1); }
const box = reg.boxes.find(b => b.slug === it.box);
const notesP = join(KIT, '03-site', 'content', `${slug}.md`);
const notes = existsSync(notesP) ? readFileSync(notesP, 'utf8').trim() : '(no notes file)';
const repDir = join(KIT, '03-site', 'ingest-reports');
const rep = existsSync(repDir) ? readdirSync(repDir).filter(f => f.startsWith(`${slug}-`)).sort().pop() : null;
const report = rep ? readFileSync(join(repDir, rep), 'utf8') : '(no ingest report)';
const prep = existsSync(join(ship, 'prepare.txt')) ? readFileSync(join(ship, 'prepare.txt'), 'utf8') : '';
const manual = (prep.split('CHECK BY HAND')[1] || '').split('\n').filter(l => /^\s+- /.test(l)).map(l => l.trim());
const glyphs = readFileSync(join(KIT, '03-site', 'src', 'lib', 'glyphs.mjs'), 'utf8');
const f = it.facts || {};
const open = [
  !it.why && 'Why-line (140 characters, your voice) for the card. Reply "approved, why: <text>" to add it in one go.',
  !/^## Why I built it/m.test(notes) && 'Optional: a short "Why I built it" paragraph and 3 to 5 "What I learned" bullets for the slug page.',
  !it.box && it.type === 'lesson' && `No box set: it stands loose on the Lessons shelf. Boxes: ${reg.boxes.map(b => b.slug).join(', ')}.`,
  !glyphs.includes(`'${slug}':`) && !glyphs.includes(`\n  ${slug}:`) && 'No glyph of its own yet (shows a plain book). ITGuy can draw one after launch.',
  it.type === 'lesson' && ['stages', 'time', 'level', 'costsYou'].filter(k => f[k] == null).length && `Missing fact tiles: ${['stages', 'time', 'level', 'costsYou'].filter(k => f[k] == null).join(', ')}.`,
  it.name.length > 20 && !it.spineName && `The name is ${it.name.length} characters, too long for a book spine. ITGuy will add a short "spineName" (about 18 characters) unless you name one.`,
  !readFileSync(join(KIT, '03-site', 'src', 'lib', 'card-art.mjs'), 'utf8').includes(`'${slug}':`) && !readFileSync(join(KIT, '03-site', 'src', 'lib', 'card-art.mjs'), 'utf8').includes(`\n  ${slug}:`) && 'Card picture: it has the generic illustration for now. ITGuy (or Claude Code) draws a bespoke scene in 03-site/src/lib/card-art.mjs, or you send a photo or chart for registry art.card.',
  manual.length && `${manual.length} path(s) flagged by prepare-lesson need a look (ITGuy checks these before deploy).`,
].filter(Boolean);
const summary = [
  `${it.name}${it.fullName && it.fullName !== it.name ? ` (${it.fullName})` : ''}`,
  `No. ${String(it.no ?? 0).padStart(3, '0')} · ${it.type}${box ? ` · box: ${box.name}` : ''} · colour ${(it.colors || []).join('/')}`,
  `Lesson: ${it.url}`, `Slug page: ${reg.site.url}/make/${slug}/`,
  `One-liner: ${it.oneLiner}`, it.why ? `Why: ${it.why}` : 'Why: (none yet)',
  `Facts: ${[f.stages && `${f.stages} stages`, f.timeLabel || (f.time || '').replace(/^PT/, '').replace('H', ' h ').replace('M', ' min').trim(), f.level, f.costsYou && `costs you ${f.costsYou}`].filter(Boolean).join(', ') || '(none)'}`,
];
writeFileSync(join(ship, 'APPROVAL.md'), [`# Approve: ${it.name}`, '', ...summary.map(s => `- ${s}`), '',
  '## Needs you', ...(open.length ? open.map(o => `- ${o}`) : ['- Nothing. Approve as is if the screenshots look right.']), '',
  '## Notes page text (03-site/content/' + slug + '.md)', '', notes, '',
  '## Screenshots', '', ...['home', 'slug-page', 'lessons-home'].flatMap(n => [`- shots/${n}-desktop.png`, `- shots/${n}-mobile.png`]), '',
  '## After you approve', '', 'Deploys the lesson and the shelf, then creates an unpublished draft post on ayebee.me for you to rewrite.', '',
  '---', '', '## Ingest report', '', report].join('\n'));
let tg = [`New lesson ready for your OK: ${it.name}`, '', ...summary, '', 'Needs you:', ...(open.length ? open.map(o => `- ${o}`) : ['- Nothing.']), '',
  'Notes page text:', notes.replace(/^## /gm, '').slice(0, 1800), '',
  'Reply: "approved", "approved, why: <text>", edits, or "no". Screenshots attached (home, slug page, Lessons home; desktop and mobile).'].join('\n');
if (tg.length > 3900) tg = tg.slice(0, 3880) + '\n[...] full text in APPROVAL.md';
writeFileSync(join(ship, 'TELEGRAM.txt'), tg + '\n');
console.log(`approval packet: ${join(ship, 'APPROVAL.md')}\ntelegram text:   ${join(ship, 'TELEGRAM.txt')} (${tg.length} chars)`);
