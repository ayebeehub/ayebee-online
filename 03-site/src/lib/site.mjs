// Everything the pages need, derived from ../registry.json + ../02-seo-routing/config.json.
// Uses the kit's own loader and JSON-LD builder, so the site and the SEO generator can never disagree.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { load, noLabel } from '../../../02-seo-routing/lib/registry.mjs';

const ROOT = process.cwd(); // the 03-site folder (npm scripts and astro both run from here)
const KIT = resolve(ROOT, '..');

export const ctx = load({
  registryPath: join(KIT, 'registry.json'),
  configPath: join(KIT, '02-seo-routing', 'config.json'),
});
export { noLabel };

export const APEX = ctx.apex;
export const LESSONS_HOME = `https://${ctx.hosts.lessons}/`;
export const site = ctx.site;

// ---------- episodes (YouTube feed, cached by scripts/fetch-episodes.mjs) ----------
export const episodes = (() => {
  const p = join(ROOT, 'data', 'episodes.json');
  if (!existsSync(p)) return [];
  return JSON.parse(readFileSync(p, 'utf8'))
    .filter(e => e && e.id)
    .sort((a, b) => (b.published || '').localeCompare(a.published || ''));
})();

// ---------- ship log ----------
export const log = (() => {
  const p = join(ROOT, 'data', 'log.json');
  if (!existsSync(p)) return [];
  return (JSON.parse(readFileSync(p, 'utf8')).entries || [])
    .filter(e => e && e.date && e.text)
    .sort((a, b) => b.date.localeCompare(a.date));
})();
export const logFor = slug => log.filter(e => e.slug === slug);

// ---------- per-item notes (content/<slug>.md) ----------
// Format: "## Heading" sections. Paragraphs, "- " bullets, [links](url) and **bold** are supported.
export function notesFor(slug) {
  const p = join(ROOT, 'content', `${slug}.md`);
  if (!existsSync(p)) return {};
  const out = {};
  const raw = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  for (const chunk of raw.split(/^## /m).slice(1)) {
    const nl = chunk.indexOf('\n');
    const head = chunk.slice(0, nl < 0 ? undefined : nl).trim().toLowerCase();
    const body = nl < 0 ? '' : chunk.slice(nl + 1).trim();
    if (body) out[head] = body;
  }
  return out;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
export const isList = md => md.split('\n').every(l => /^\s*-\s+/.test(l) || !l.trim());
export const listItems = md => md.split('\n').filter(l => /^\s*-\s+/.test(l)).map(l => inline(l.replace(/^\s*-\s+/, '')));
// A block that is nothing but an image becomes a figure. `![caption](/path)` = framed screenshot,
// `!p[caption](/path)` = plain image (portraits, diagrams). Nothing else in the kit uses this syntax.
const FIG = /^(!p?)\[(.*)\]\(([^)\s]+)\)$/;
export const mdToHtml = md => md.split(/\n{2,}/).map(block => {
  const m = FIG.exec(block.trim());
  if (m) {
    const plain = m[1] === '!p';
    const cap = inline(m[2]);
    const src = m[3];
    return `<figure class="${plain ? 'plain' : 'frame'}"><img src="${src}" alt="${cap.replace(/"/g, '&quot;')}" loading="lazy" decoding="async" />` +
      (m[2] ? `<figcaption>${cap}</figcaption>` : '') + '</figure>';
  }
  return isList(block) ? `<ul>${listItems(block).map(li => `<li>${li}</li>`).join('')}</ul>` : `<p>${inline(block.replace(/\n/g, ' '))}</p>`;
}).join('');
export const mdInline = md => inline(md.replace(/\n/g, ' '));

// ---------- display helpers ----------
export const TYPE_LABEL = { lesson: 'Lesson', tool: 'Tool', experiment: 'Experiment', talk: 'Talk' };
export const STATUS_LABEL = { live: 'Live', building: 'Coming soon', retired: 'In storage' };
export const SHELF_PATH = { lessons: LESSONS_HOME, tools: '/tools/', experiments: '/lab/', talks: '/talks/' };
export const SHELF_LABEL = { lessons: 'Lessons', tools: 'Tools', experiments: 'Experiments', talks: 'Talks' };

// Stable pseudo-random per slug, so spine heights vary but never change between builds.
export function hashOf(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

export const fmtDate = iso => {
  if (!iso) return null;
  const d = new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
};
export const fmtMonth = iso => {
  if (!iso) return null;
  const d = new Date(/^\d{4}-\d{2}$/.test(iso) ? iso + '-01T00:00:00Z' : iso);
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

import { mix, luminance } from './colors.mjs';
export { mix, luminance };

export const itemBySlug = slug => ctx.items.find(i => i.slug === slug);
export const boxBySlug = slug => ctx.boxes.find(b => b.slug === slug);
export const live = it => it.status === 'live';
export const hasPage = it => !ctx.cfg.canonicalOverride?.[it.slug];
export const pageHref = it => it.pagePath; // /make/<slug>/ or the override (/talks/)

// ---------- homepage shelf order ----------
// Brief: newest live first, then featured, then the rest of live, then building. Cap 8 objects.
const byNewest = (a, b) => (b.launched || '').localeCompare(a.launched || '') || (b.no ?? -1) - (a.no ?? -1);
export function shelfOrder(list) {
  const lv = list.filter(live).sort(byNewest);
  const newest = lv.slice(0, 1);
  const featured = lv.slice(1).filter(i => i.featured);
  const restLive = lv.slice(1).filter(i => !i.featured);
  const building = list.filter(i => i.status === 'building').sort((a, b) => (a.no ?? 1e9) - (b.no ?? 1e9) || a.name.localeCompare(b.name));
  return [...newest, ...featured, ...restLive, ...building];
}
export const CAP = site.homepageCapPerShelf || 8;

// lessons shelf: box sets (in box order) plus any loose lessons with no box
export function lessonShelf() {
  const lessons = ctx.items.filter(i => i.type === 'lesson' && i.status !== 'retired');
  const loose = shelfOrder(lessons.filter(i => !i.box)).map(it => ({ kind: 'lesson', it }));
  const boxes = ctx.boxes.map(b => ({ kind: 'box', box: b }));
  return { objects: [...boxes, ...loose], total: lessons.length };
}

// the default selection on desktop: first featured live item, else first live item
export const defaultPick = () => (ctx.ordered.find(i => i.featured && live(i)) || ctx.ordered.find(live))?.slug;

// Data shipped to the shelf island (only what the detail card needs).
export function cardData(it) {
  return {
    slug: it.slug,
    no: it.no == null ? (it.status === 'building' ? 'Soon' : '') : noLabel(it.no),
    name: it.name,
    type: TYPE_LABEL[it.type],
    status: STATUS_LABEL[it.status],
    live: live(it),
    desc: it.oneLiner,
    why: it.why || null,
    color: it.colors?.[0] || null,
    ink: it.colors?.[1] || null,
    shot: it.art?.shot ? (/^https?:/.test(it.art.shot) ? it.art.shot : '/' + it.art.shot.replace(/^\//, '')) : null,
    // the card picture: registry art.card (a photo or chart) if set, else the generated illustration
    art: it.art?.card ? (/^https?:/.test(it.art.card) ? it.art.card : '/' + it.art.card.replace(/^\//, '')) : `/art/cards/${it.slug}.svg`,
    open: live(it) && !it.notesOnly ? it.currentUrl : null,
    notesOnly: !!it.notesOnly,
    openLabel: it.type === 'experiment' ? 'Play it' : 'Open it',
    notes: pageHref(it),
    box: it.box,
    external: it.type === 'talk',
  };
}
