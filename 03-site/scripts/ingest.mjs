#!/usr/bin/env node
// Reads a live lesson (or tool, or experiment) and puts it on the ayebee.online shelf.
//
//   node scripts/ingest.mjs https://lessons.ayebee.online/personal-privacy/      # dry run: shows what would change
//   node scripts/ingest.mjs https://lessons.ayebee.online/personal-privacy/ --write
//   node scripts/ingest.mjs <url> --write --refresh     # also overwrite fields AB already set, from the passport only
//   node scripts/ingest.mjs <url> --box own-your-data   # choose the box set for a brand-new lesson
//   node scripts/ingest.mjs http://lesson-x/x/ --as https://lessons.ayebee.online/x/   # read it before DNS is live
//   node scripts/ingest.mjs --check-all                 # drift report for every live self-hosted thing
//   node scripts/ingest.mjs --check-all --write         # apply passport updates found by the drift check
//
// Sources, strongest first:
//   1. the passport, <url>/ayebee.json (04-lessons/PASSPORT.md): written by whoever built the lesson
//   2. the page's own JSON-LD (Course / WebApplication) and meta tags
//   3. the page itself: title, headings, visible text (suggestions in the report only, never written)
//
// Rules: the passport may fill or (with --refresh) replace fields; the page may only fill fields that are empty.
// Nothing AB wrote by hand is overwritten without --refresh. Nothing is deployed: after --write, review the diff
// and the report in ingest-reports/, then `npm run og && npm run build`.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const argv = process.argv.slice(2);
const flag = n => argv.includes(n);
const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const WRITE = flag("--write");
let REFRESH = flag('--refresh');
const NO_SHOT = flag('--no-shot'), FORCE = flag('--force');
const KIT = '..';
const REG = join(KIT, 'registry.json');
const CFG = join(KIT, '02-seo-routing', 'config.json');
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // IST date
const BANNED = ['transform', 'unlock', 'leverage', 'seamless', 'cutting-edge', 'journey'];

const reg = JSON.parse(readFileSync(REG, 'utf8'));
const cfg = JSON.parse(readFileSync(CFG, 'utf8'));
const palette = Object.entries(cfg.palette || {}).filter(([k]) => !k.startsWith('_')).map(([name, c]) => ({ name, c }));

// ---------------------------------------------------------------- fetching and reading a page
async function get(url, asJson = false) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'ayebee-online-ingest', accept: asJson ? 'application/json' : 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
    const body = await r.text();
    return { ok: r.ok, status: r.status, url: r.url, body };
  } catch (e) { return { ok: false, status: 0, url, body: '', error: e.message }; }
}
const decode = s => (s || '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const strip = s => decode(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
function readPage(html) {
  const meta = name => decode((html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)`, 'i')) ||
    html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, 'i')) || [])[1] || '').trim() || null;
  const ld = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1]); for (const n of [].concat(j['@graph'] || j)) ld.push(n); } catch { /* ignore broken blocks */ }
  }
  const types = n => [].concat(n['@type'] || []);
  const thing = ld.find(n => types(n).some(t => ['Course', 'LearningResource', 'WebApplication', 'SoftwareApplication', 'VideoGame'].includes(t)));
  const body = html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ');
  const heads = tag => [...body.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'gi'))].map(m => strip(m[1])).filter(Boolean);
  const stageLinks = new Set([...html.matchAll(/href=["'][^"']*?(stage|step|module|lesson)[-_]?(\d+)/gi)].map(m => m[2]));
  return {
    title: strip((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]) || null,
    description: meta('description') || meta('og:description'),
    ogImage: meta('og:image'),
    h1: heads('h1')[0] || null,
    h2: heads('h2').slice(0, 20),
    thing,
    stageGuess: stageLinks.size > 1 ? stageLinks.size : null,
    text: strip(body).slice(0, 6000),
    hasBar: /ayebee\.online\/bar\.js/.test(html),
  };
}

// ---------------------------------------------------------------- notes file (content/<slug>.md) as ordered sections
const notesPath = slug => join('content', `${slug}.md`);
function readNotes(slug) {
  const p = notesPath(slug);
  if (!existsSync(p)) return [];
  return readFileSync(p, 'utf8').replace(/\r\n/g, '\n').split(/^## /m).slice(1).map(c => {
    const nl = c.indexOf('\n');
    return { head: c.slice(0, nl < 0 ? undefined : nl).trim(), body: nl < 0 ? '' : c.slice(nl + 1).trim() };
  });
}
const writeNotes = (slug, secs) => writeFileSync(notesPath(slug), secs.filter(s => s.body).map(s => `## ${s.head}\n${s.body}\n`).join('\n'));

// ---------------------------------------------------------------- one thing
async function ingest(inputUrl, { quiet = false } = {}) {
  const changes = [], warnings = [], suggestions = [];
  const page = await get(inputUrl);
  if (!page.ok) throw new Error(`${inputUrl} answered ${page.status || page.error}. A lesson must be live before it goes on the shelf.`);
  const finalUrl = page.url.endsWith('/') || /\.[a-z0-9]+$/i.test(new URL(page.url).pathname) ? page.url : page.url + '/';
  const pg = readPage(page.body);
  const pp = await get(new URL('ayebee.json', finalUrl).href, true);
  let passport = null;
  if (pp.ok) { try { passport = JSON.parse(pp.body); } catch { warnings.push('ayebee.json exists but is not valid JSON; ignored'); } }
  else warnings.push('No passport (ayebee.json) found. Only empty fields were filled from the page; ask for a passport (04-lessons/PASSPORT.md) for a complete card.');

  // which registry record?
  const pathSlug = new URL(finalUrl).pathname.split('/').filter(Boolean)[0] || new URL(finalUrl).host.split('.')[0];
  const slug = opt('--slug') || passport?.slug || pathSlug;
  let it = reg.items.find(i => i.slug === slug) || reg.items.find(i => i.url === finalUrl);
  const isNew = !it;
  if (isNew) {
    const type = passport?.type || 'lesson';
    it = { no: null, slug, name: passport?.name || pg.thing?.name || pg.h1 || slug, type, box: null, status: 'building', url: finalUrl, legacyUrls: [], index: true,
      oneLiner: null, why: null, colors: null, art: { glyph: `art/glyphs/${slug}.svg`, cover: null, screen: null, shot: null }, launched: null, updated: null,
      featured: false, waitlist: false, related: [], stack: [] };
    reg.items.push(it);
    changes.push(['record', '(none)', `new ${type} "${it.name}"`]);
  }
  const src = {}; // field -> where the value came from, for the report
  const empty = v => v == null || v === '' || (Array.isArray(v) && !v.length);
  // set a top-level or nested field following the merge rules
  function set(path, value, from) {
    if (empty(value)) return;
    const keys = path.split('.');
    let o = it; for (const k of keys.slice(0, -1)) o = (o[k] ??= {});
    const k = keys.at(-1), cur = o[k];
    const may = empty(cur) || (REFRESH && from === 'passport');
    if (!may || JSON.stringify(cur) === JSON.stringify(value)) return;
    o[k] = value; src[path] = from;
    changes.push([path, empty(cur) ? '(empty)' : JSON.stringify(cur).slice(0, 60), `${JSON.stringify(value).slice(0, 80)}  [${from}]`]);
  }
  const P = passport || {}, L = pg.thing || {};

  // identity and copy
  set('name', P.name, 'passport');
  set('oneLiner', P.oneLiner, 'passport');
  set('spineName', P.spineName, 'passport');
  set('oneLiner', L.description && L.description.length <= 90 ? L.description : null, 'page JSON-LD');
  set('oneLiner', pg.description && pg.description.length <= 90 ? pg.description : null, 'page meta');
  set('why', P.why, 'passport');
  set('stack', P.stack, 'passport');
  set('related', P.related, 'passport');
  set('sitemapPaths', P.pages, 'passport');

  // facts
  const F = P.facts || {};
  for (const k of ['stages', 'time', 'timeLabel', 'level', 'costsYou', 'does', 'realOrDemo', 'needsAccount', 'price']) set(`facts.${k}`, F[k], 'passport');
  set('facts.for', P.for, 'passport');
  set('facts.time', /^PT/.test(L.timeRequired || '') ? L.timeRequired : null, 'page JSON-LD');
  set('facts.level', L.educationalLevel, 'page JSON-LD');
  const ldParts = [].concat(L.hasPart || L.syllabusSections || []).length || L.numberOfLessons || null;
  set('facts.stages', ldParts, 'page JSON-LD');
  if (it.type === 'lesson' && empty(it.facts?.stages) && pg.stageGuess) suggestions.push(`The page links to ${pg.stageGuess} numbered stages. If that is the stage count, add "facts": { "stages": ${pg.stageGuess} } to the passport.`);
  if (it.facts && !Object.values(it.facts).some(v => !empty(v))) delete it.facts;

  // box
  const box = opt('--box') || P.box;
  if (box && box !== it.box) {
    if (!reg.boxes.some(b => b.slug === box)) throw new Error(`Box "${box}" is not in registry.json. Add a box record first (slug, name, order, color, labelInk, glyph, blurb), or use one of: ${reg.boxes.map(b => b.slug).join(', ')}`);
    if (empty(it.box) || REFRESH || opt('--box')) { changes.push(['box', it.box ?? '(none)', box]); it.box = box; }
  }
  if (it.type === 'lesson' && !it.box) warnings.push('No box set. It will sit loose on the Lessons shelf (fine if it has no planned siblings); pass --box <slug> otherwise.');

  // url, status, number, dates
  const url = opt('--as') || P.url || finalUrl;
  if (url !== it.url) { changes.push(['url', it.url, url]); it.url = url; }
  const goingLive = it.status !== 'live';
  if (goingLive) { changes.push(['status', it.status, 'live']); it.status = 'live'; it.waitlist = false; }
  if (it.no == null && it.type !== 'talk') {
    const next = Math.max(0, ...reg.items.map(i => i.no || 0)) + 1;
    it.no = next; changes.push(['no', 'Soon', `No. ${String(next).padStart(3, '0')}`]);
  }
  set('launched', P.launched || (goingLive ? today : null), P.launched ? 'passport' : 'today');
  const newerUpdate = P.updated && (!it.updated || P.updated > it.updated);
  if (newerUpdate) { changes.push(['updated', it.updated ?? '(empty)', P.updated]); it.updated = P.updated; }

  // colours: passport (if it is a palette colour), else keep, else pick one not used in the same box
  const inPalette = c => palette.some(p => p.c[0].toLowerCase() === c?.[0]?.toLowerCase());
  if (P.colors && !inPalette(P.colors)) warnings.push(`Passport colours ${P.colors.join('/')} are not in the palette (config.json > palette); ignored.`);
  if (P.colors && inPalette(P.colors)) set('colors', P.colors, 'passport');
  if (empty(it.colors)) {
    const usedBox = new Set(reg.items.filter(i => i.box && i.box === it.box && i.colors).map(i => i.colors[0].toLowerCase()));
    const usedAll = new Set(reg.items.filter(i => i.colors).map(i => i.colors[0].toLowerCase()));
    const boxColor = reg.boxes.find(b => b.slug === it.box)?.color?.toLowerCase();
    const boxColors = new Set(reg.boxes.map(b => b.color.toLowerCase()));
    const pick = palette.find(p => !usedAll.has(p.c[0].toLowerCase()) && !boxColors.has(p.c[0].toLowerCase()))
      || palette.find(p => !usedAll.has(p.c[0].toLowerCase()) && p.c[0].toLowerCase() !== boxColor)
      || palette.find(p => !usedBox.has(p.c[0].toLowerCase()) && p.c[0].toLowerCase() !== boxColor) || palette[0];
    it.colors = [...pick.c]; changes.push(['colors', '(empty)', `${pick.name} ${pick.c.join('/')}  [palette]`]);
  }

  // screenshot: passport's own, else take one
  const shotFile = join('public', 'shots', `${it.slug}.png`);
  it.art ??= {};
  if (empty(it.art.shot) || REFRESH) {
    mkdirSync(join('public', 'shots'), { recursive: true });
    let got = false;
    if (P.screenshot) {
      try {
        const r = await fetch(new URL(P.screenshot, finalUrl), { signal: AbortSignal.timeout(20000) });
        if (r.ok && WRITE) writeFileSync(shotFile, Buffer.from(await r.arrayBuffer()));
        got = r.ok;
      } catch { /* fall through to taking one */ }
    }
    if (!got && !NO_SHOT) {
      try {
        const { chromium } = createRequire(import.meta.url)('playwright');
        if (WRITE) {
          const b = await chromium.launch();
          try {
            const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
            await p.goto(finalUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
            await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
            await p.evaluate(() => document.getElementById('ayebee-bar')?.remove());
            await p.screenshot({ path: shotFile });
          } finally { await b.close(); }
        }
        got = true;
      } catch (e) { warnings.push(`No screenshot: ${/Cannot find module/.test(e.message) ? 'Playwright not installed here (npx playwright install chromium), or pass a screenshot in the passport' : e.message.split('\n')[0]}`); }
    }
    if (got && it.art.shot !== `shots/${it.slug}.png`) { changes.push(['art.shot', it.art.shot ?? '(empty)', `shots/${it.slug}.png`]); it.art.shot = `shots/${it.slug}.png`; }
  }

  // notes
  const secs = readNotes(it.slug);
  const sec = h => secs.find(s => s.head.toLowerCase() === h.toLowerCase());
  const noteChanges = [];
  function setSec(head, body, from) {
    if (empty(body)) return;
    const s = sec(head);
    if (s && s.body && !(REFRESH && from === 'passport')) return;
    if (s) { if (s.body === body) return; s.body = body; } else secs.push({ head, body });
    noteChanges.push(`## ${head}  [${from}]`);
  }
  const summary = P.summary || (L.description && L.description.length > 90 ? L.description : null) || (pg.description && pg.description.length > 90 ? pg.description : null);
  setSec('What it is', summary, P.summary ? 'passport' : 'page');
  if (!sec('What it is') && sec('What it will be')) { sec('What it will be').head = 'What it is'; noteChanges.push('## What it will be -> What it is (rewrite it in the past tense of a thing that exists)'); }
  const willBe = sec('What it will be'); if (willBe && sec('What it is') !== willBe) { secs.splice(secs.indexOf(willBe), 1); noteChanges.push('removed ## What it will be (now live)'); }
  const closer = sec('Closer'); if (goingLive && closer && /^Not ready yet/i.test(closer.body)) { secs.splice(secs.indexOf(closer), 1); noteChanges.push('removed the being-built ## Closer'); }
  setSec('For', P.for, 'passport');
  setSec('Why I built it', P.whyLong, 'passport');
  setSec('What I learned building it', (P.learned || []).map(l => `- ${l}`).join('\n'), 'passport');
  const covers = P.covers?.length ? P.covers : [].concat(L.hasPart || []).map(x => x?.name).filter(Boolean);
  setSec('What it covers', covers.map(c => `- ${c}`).join('\n'), P.covers?.length ? 'passport' : 'page JSON-LD');
  const willCover = sec('What it will cover'); if (willCover && sec('What it covers')) { secs.splice(secs.indexOf(willCover), 1); noteChanges.push('removed ## What it will cover (now live)'); }
  if (!sec('What it is')) warnings.push('No "What it is" paragraph from the passport or the page. Write one in content/' + it.slug + '.md (the agent playbook covers this).');
  if (!sec('Why I built it') && !it.why) suggestions.push('No why-line yet: add "why" to the passport or the registry (140 characters, AB\'s voice).');
  if (!existsSync(join('src', 'lib', 'glyphs.mjs')) || !readFileSync(join('src', 'lib', 'glyphs.mjs'), 'utf8').includes(`'${it.slug}':`) && !readFileSync(join('src', 'lib', 'glyphs.mjs'), 'utf8').includes(`\n  ${it.slug}:`))
    suggestions.push(`No glyph for "${it.slug}" yet; it shows a plain book glyph. Add one to src/lib/glyphs.mjs (24px grid, 1.75 stroke, one idea that says the topic).`);
  if (!pg.hasBar) warnings.push('The lesson page does not load the AyeBee bar: add <script src="https://ayebee.online/bar.js" data-slug="' + it.slug + '" defer></script> before </body>.');
  if (pg.h2.length) suggestions.push('Headings found on the page (possible stages or modules): ' + pg.h2.slice(0, 12).join(' | '));

  // log
  const logP = join('data', 'log.json');
  const log = JSON.parse(readFileSync(logP, 'utf8'));
  let logAdded = null;
  if (goingLive && !log.entries.some(e => e.slug === it.slug && /^Shipped/.test(e.text))) {
    logAdded = { date: it.launched || today, slug: it.slug, text: `Shipped as No. ${String(it.no).padStart(3, '0')}.` };
    log.entries.push(logAdded);
  }

  // checks
  const errors = [];
  if (!it.oneLiner) errors.push('No one-liner: put "oneLiner" (90 characters max) in the passport.');
  if (it.oneLiner?.length > 90) errors.push(`One-liner is ${it.oneLiner.length} characters (max 90).`);
  if (it.why?.length > 140) errors.push(`Why-line is ${it.why.length} characters (max 140).`);
  const allText = [it.name, it.oneLiner, it.why, ...secs.map(s => s.body)].filter(Boolean).join('\n');
  if (allText.includes('—')) errors.push('Em dash found in the copy. Use a comma, colon or full stop.');
  for (const w of BANNED) if (new RegExp(`\\b${w}`, 'i').test(allText)) warnings.push(`Banned word "${w}" in the copy.`);

  // report
  const report = [
    `# Ingest: ${it.name} (${it.slug})`, '', `Source: ${url}  `, `Run: ${new Date().toISOString()}  `, `Passport: ${passport ? 'yes' : 'no'}  `, `Mode: ${WRITE ? 'written' : 'dry run'}${REFRESH ? ', refresh' : ''}`, '',
    '## Registry changes', '', ...(changes.length ? changes.map(([k, a, b]) => `- **${k}**: ${a} -> ${b}`) : ['- none']), '',
    '## Notes changes (content/' + it.slug + '.md)', '', ...(noteChanges.length ? noteChanges.map(n => `- ${n}`) : ['- none']), '',
    ...(logAdded ? ['## Log', '', `- ${logAdded.date}: ${logAdded.text}`, ''] : []),
    ...(errors.length ? ['## Errors (nothing written until fixed)', '', ...errors.map(e => `- ${e}`), ''] : []),
    ...(warnings.length ? ['## Warnings', '', ...warnings.map(w => `- ${w}`), ''] : []),
    ...(suggestions.length ? ['## Suggestions', '', ...suggestions.map(s => `- ${s}`), ''] : []),
    '## Page text (for the agent writing the notes; first 6000 characters)', '', '```', pg.text, '```', '',
  ].join('\n');
  mkdirSync('ingest-reports', { recursive: true });
  const reportPath = join('ingest-reports', `${it.slug}-${today}.md`);
  writeFileSync(reportPath, report);

  if (!quiet) {
    console.log(`\n${it.name}  (${url})  passport: ${passport ? 'yes' : 'no'}`);
    for (const [k, a, b] of changes) console.log(`  ${k.padEnd(18)} ${String(a).padEnd(24)} -> ${b}`);
    for (const n of noteChanges) console.log(`  notes              ${n}`);
    if (logAdded) console.log(`  log                ${logAdded.date}: ${logAdded.text}`);
    for (const e of errors) console.log(`  ERROR  ${e}`);
    for (const w of warnings) console.log(`  warn   ${w}`);
    console.log(`  report ${reportPath}`);
  }
  if (errors.length && !FORCE) { console.log('\nNot written: fix the errors above (or --force).'); process.exitCode = 1; return { changed: false }; }
  const changed = changes.length || noteChanges.length || logAdded;
  if (WRITE && changed) {
    reg.updated = today;
    writeFileSync(REG, JSON.stringify(reg, null, 2) + '\n');
    writeNotes(it.slug, secs);
    writeFileSync(logP, JSON.stringify(log, null, 2) + '\n');
    console.log(`\nWritten: registry.json, content/${it.slug}.md, data/log.json${it.art?.shot ? `, ${shotFile}` : ''}.`);
    console.log('Next: review the diff and the report, then: npm run og && npm run build');
  } else if (!WRITE) console.log('\nDry run. Add --write to apply.');
  return { changed };
}

// ---------------------------------------------------------------- drift check across everything live
async function checkAll() {
  const apexHosts = ['lessons.ayebee.online', 'tools.ayebee.online', 'lab.ayebee.online'];
  const live = reg.items.filter(i => i.status === 'live' && apexHosts.includes(new URL(i.url).host));
  const moved = i => !(i.legacyUrls || []).length || cfg.cutover?.[i.slug] === true;
  console.log(`Checking ${live.length} live things on the ayebee.online subdomains\n`);
  const drift = [];
  for (const it of live) {
    const url = moved(it) ? it.url : it.legacyUrls[0];
    const page = await get(url);
    const pp = page.ok ? await get(new URL('ayebee.json', page.url.endsWith('/') ? page.url : page.url + '/').href, true) : { ok: false };
    let P = null; if (pp.ok) { try { P = JSON.parse(pp.body); } catch { /* invalid */ } }
    const notes = [];
    if (!page.ok) notes.push(`DOWN (${page.status || page.error})`);
    if (page.ok && !P) notes.push('no passport');
    if (P?.updated && (!it.updated || P.updated > it.updated)) notes.push(`updated ${it.updated ?? '-'} -> ${P.updated}`);
    if (P?.facts) for (const [k, v] of Object.entries(P.facts)) if (v != null && JSON.stringify(it.facts?.[k]) !== JSON.stringify(v)) notes.push(`facts.${k} ${it.facts?.[k] ?? '-'} -> ${v}`);
    if (P?.oneLiner && P.oneLiner !== it.oneLiner) notes.push('one-liner differs');
    console.log(`  ${it.slug.padEnd(18)} ${notes.length ? notes.join('; ') : 'in sync'}`);
    if (P && notes.some(n => !/^DOWN|no passport/.test(n))) drift.push(url);
  }
  if (WRITE) { REFRESH = true; for (const u of drift) await ingest(u); }
  else if (drift.length) console.log(`\n${drift.length} with passport changes. Re-run with --write to apply them (passport values only).`);
}

if (flag('--check-all')) await checkAll();
else if (argv[0] && /^https?:/.test(argv[0])) await ingest(argv[0]);
else { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 20).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exitCode = 1; }
