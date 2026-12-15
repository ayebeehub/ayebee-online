#!/usr/bin/env node
// Writes a first-draft ayebee.json (the passport, PASSPORT.md) for a lesson folder that has none, from the page itself.
//
//   node 04-lessons/draft-passport.mjs <site-dir> <slug> [--box <box>] [--url <final url>]
//
// It only states what the page states: name from the title/h1, one-liner from the meta description (only if it fits
// 90 characters), stage count, time and level when the page says them, section headings as a covers suggestion.
// why / whyLong / learned are AB's and stay null. Never overwrites an existing ayebee.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const [dirArg, slug] = args.filter((a, i) => !a.startsWith('--') && !['--box', '--url'].includes(args[i - 1]));
if (!dirArg || !slug) { console.error('usage: draft-passport.mjs <site-dir> <slug> [--box b] [--url u]'); process.exit(1); }
const dir = resolve(dirArg), out = join(dir, 'ayebee.json');
if (existsSync(out)) { console.log('passport: already present, left alone'); process.exit(0); }
const html = readFileSync(join(dir, 'index.html'), 'utf8');
const dec = s => (s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = s => dec(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const meta = n => dec((html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${n}["'][^>]*content=["']([^"']*)`, 'i')) || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${n}["']`, 'i')) || [])[1] || '').trim();
const body = strip(html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' '));
const title = strip((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]).replace(/\s*[|·:–-]\s*AyeBee (Lessons|Learning|Online).*$/i, '').replace(/^AyeBee (Lessons|Learning)\s*[|·:–-]\s*/i, '');
const h1 = strip((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]);
const desc = meta('description') || meta('og:description');
const stages = +(body.match(/\b(\d{1,2})\s+(?:stages|modules|chapters)\b/i) || [])[1] || null;
const t = body.match(/(\d{2,3})\s*(?:–|-|to)\s*(\d{2,3})\s*min/i) || body.match(/(?:about|around|~)\s*(\d{2,3})\s*min/i);
const mins = t ? Math.round(t[2] ? (+t[1] + +t[2]) / 2 : +t[1]) : null;
const iso = mins ? (mins >= 60 ? `PT${Math.floor(mins / 60)}H${mins % 60 ? (mins % 60) + 'M' : ''}` : `PT${mins}M`) : null;
const level = (body.match(/\b(Beginner|Intermediate|Advanced)\b/i) || [])[1] || null;
const h2 = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => strip(m[1])).filter(Boolean).slice(0, 30);
const firstSentence = d => (d.match(/^[^.!?]+[.!?]/) || [d])[0].trim();
const one = desc && desc.length <= 90 ? desc : desc && firstSentence(desc).length <= 90 ? firstSentence(desc) : null;
const p = {
  $schema: 'https://ayebee.online/schema/ayebee-passport.v1.json', version: 1, slug, name: (title || h1 || slug).slice(0, 40), type: 'lesson',
  box: opt('--box'), url: opt('--url') || `https://lessons.ayebee.online/${slug}/`, oneLiner: one,
  summary: desc && desc.length > 90 ? desc : null, for: null, why: null, whyLong: null, learned: [],
  covers: [], facts: { stages, time: iso, timeLabel: t ? (t[2] ? `${t[1]} to ${t[2]} min` : `About ${t[1]} min`) : null, level: level ? level[0].toUpperCase() + level.slice(1).toLowerCase() : null, costsYou: null },
  stack: ['Interactive HTML', 'Self-hosted'], colors: null, launched: null, updated: null, pages: [], screenshot: null, related: [],
};
writeFileSync(out, JSON.stringify(p, null, 2) + '\n');
console.log(`passport: drafted ${out}`);
console.log(`  name "${p.name}"  oneLiner ${one ? `"${one}"` : 'NONE (write one, 90 chars max, leading with what it does)'}`);
console.log(`  stages ${stages ?? '?'}  time ${iso ?? '?'}${t ? ` (page says "${t[0]}")` : ''}  level ${p.facts.level ?? '?'}`);
if (h2.length) console.log(`  headings on the page (possible covers): ${h2.join(' | ')}`);
