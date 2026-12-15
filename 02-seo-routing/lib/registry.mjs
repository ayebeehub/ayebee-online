// Loads registry.json + config.json and exposes the derived views every generator needs.
// No dependencies. Node 18+.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
export const KIT_ROOT = join(here, '..');

export function load({
  registryPath = join(KIT_ROOT, '..', 'registry.json'),
  configPath = join(KIT_ROOT, 'config.json'),
} = {}) {
  const reg = JSON.parse(readFileSync(registryPath, 'utf8'));
  const cfg = JSON.parse(readFileSync(configPath, 'utf8'));
  validate(reg);
  return build(reg, cfg);
}

function validate(reg) {
  const errs = [];
  const slugs = new Set();
  const boxes = new Set(reg.boxes.map(b => b.slug));
  for (const it of reg.items) {
    if (slugs.has(it.slug)) errs.push(`duplicate slug ${it.slug}`);
    slugs.add(it.slug);
    if (!['lesson', 'tool', 'experiment', 'talk'].includes(it.type)) errs.push(`${it.slug}: bad type ${it.type}`);
    if (!['live', 'building', 'retired'].includes(it.status)) errs.push(`${it.slug}: bad status ${it.status}`);
    if (it.box && !boxes.has(it.box)) errs.push(`${it.slug}: unknown box ${it.box}`);
    if (!/^https:\/\//.test(it.url)) errs.push(`${it.slug}: url must be https`);
    if (it.oneLiner && it.oneLiner.length > 90) errs.push(`${it.slug}: oneLiner over 90 chars`);
    if (it.why && it.why.length > 140) errs.push(`${it.slug}: why over 140 chars`);
  }
  if (errs.length) throw new Error('registry invalid:\n  ' + errs.join('\n  '));
}

const TYPE_SHELF = { lesson: 'lessons', tool: 'tools', experiment: 'experiments', talk: 'talks' };

function build(reg, cfg) {
  const site = reg.site;
  const apex = site.url.replace(/\/$/, '');
  const apexHost = new URL(apex).host;
  const hosts = {
    apex: apexHost,
    lessons: site.subdomains.lessons.host,
    tools: site.subdomains.tools.host,
    lab: site.subdomains.lab.host,
  };

  const slugPath = it => cfg.canonicalOverride?.[it.slug] ?? `/make/${it.slug}/`;
  const items = reg.items.map(it => ({
    ...it,
    shelf: TYPE_SHELF[it.type],
    pagePath: slugPath(it),
    pageUrl: apex + slugPath(it),
    entityId: apex + slugPath(it) + '#thing',
    productHost: new URL(it.url).host,
    productPath: new URL(it.url).pathname,
    // product URL is ours (not YouTube etc.) and sits on one of the four hosts
    selfHosted: Object.values(hosts).includes(new URL(it.url).host),
    // An app that is moving answers at its new URL only after its cutover is switched on.
    // Until then every link and every piece of markup points at the address that works today.
    movedYet: !(it.legacyUrls || []).length || cfg.cutover?.[it.slug] === true,
  })).map(it => ({
    ...it,
    currentUrl: it.movedYet ? it.url : it.legacyUrls[0],
    reachable: it.status === 'live' || it.status === 'retired',
  }));

  // Order used for every ItemList: live first (by No.), then building (by No., nulls last), retired last.
  const rank = { live: 0, building: 1, retired: 2 };
  const ordered = [...items].sort((a, b) =>
    rank[a.status] - rank[b.status] ||
    (a.no ?? 1e9) - (b.no ?? 1e9) ||
    a.name.localeCompare(b.name));

  const boxes = [...reg.boxes].sort((a, b) => a.order - b.order).map(b => ({
    ...b,
    pagePath: `/box/${b.slug}/`,
    pageUrl: `${apex}/box/${b.slug}/`,
    items: ordered.filter(i => i.box === b.slug),
  })).filter(b => b.items.length > 0);

  return { reg, cfg, site, apex, hosts, items, ordered, boxes, TYPE_SHELF };
}

export const noLabel = n => (n == null ? 'Soon' : `No. ${String(n).padStart(3, '0')}`);
