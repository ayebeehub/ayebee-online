#!/usr/bin/env node
// Writes the card art (public/art/cards/<slug>.svg) for every thing in the registry, from src/lib/card-art.mjs.
// Runs as part of every build, so a new thing gets a picture on its card the moment it is in the registry:
// its bespoke scene if one exists, otherwise the generic one (type backdrop + glyph + colours).
//   node scripts/make-card-art.mjs            # write all
//   node scripts/make-card-art.mjs --report   # list which things still use the generic picture
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { cardArtSvg, hasScene } from '../src/lib/card-art.mjs';
const reg = JSON.parse(readFileSync('../registry.json', 'utf8'));
mkdirSync('public/art/cards', { recursive: true });
const generic = [];
for (const it of reg.items) {
  writeFileSync(`public/art/cards/${it.slug}.svg`, cardArtSvg(it, reg.boxes));
  if (!hasScene(it.slug)) generic.push(it.slug);
}
console.log(`card art: ${reg.items.length} pictures in public/art/cards/` + (generic.length ? `; generic (no bespoke scene yet): ${generic.join(', ')}` : '; all bespoke'));
if (process.argv.includes('--report') && generic.length) process.exitCode = 0;
