#!/usr/bin/env node
// Creates an UNPUBLISHED draft post on ayebee.me for a lesson that just shipped, for AB to rewrite and publish.
//
//   node 04-lessons/ghost-draft.mjs <slug>            # creates the draft (does nothing if one already exists)
//   node 04-lessons/ghost-draft.mjs <slug> --dry      # prints what it would send
//
// Credentials: GHOST_URL and GHOST_ADMIN_KEY from the environment, else from /docker/static-ayebeeonline/api/.env
// (the same "ayebee.online waitlist" custom integration; Admin API keys can create posts).
// The draft never publishes itself and never emails anyone: status is "draft", no newsletter is attached.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHmac } from 'node:crypto';

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const slug = args.find(a => !a.startsWith('--'));
const DRY = args.includes('--dry');
if (!slug) { console.error('usage: ghost-draft.mjs <slug> [--dry]'); process.exit(1); }

const envFile = process.env.AYEBEE_API_ENV || '/docker/static-ayebeeonline/api/.env';
if (existsSync(envFile)) for (const line of readFileSync(envFile, 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const reg = JSON.parse(readFileSync(join(KIT, 'registry.json'), 'utf8'));
const it = reg.items.find(i => i.slug === slug);
if (!it) { console.error(`no "${slug}" in registry.json`); process.exit(1); }
if (it.status !== 'live') { console.error(`${slug} is not live yet (status ${it.status}); ship it first`); process.exit(1); }

// notes file sections
const notesP = join(KIT, '03-site', 'content', `${slug}.md`);
const secs = {};
if (existsSync(notesP)) for (const c of readFileSync(notesP, 'utf8').replace(/\r\n/g, '\n').split(/^## /m).slice(1)) {
  const nl = c.indexOf('\n'); secs[c.slice(0, nl).trim().toLowerCase()] = c.slice(nl + 1).trim();
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const paras = s => (s || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  .map(p => /^- /m.test(p) ? `<ul>${p.split('\n').map(l => l.replace(/^- /, '').trim()).filter(Boolean).map(l => `<li>${inline(l)}</li>`).join('')}</ul>` : `<p>${inline(p.replace(/\n/g, ' '))}</p>`).join('\n');
const name = it.fullName || it.name;
const make = `${reg.site.url.replace(/\/$/, '')}/make/${slug}/`;
const f = it.facts || {};
const tiles = [f.stages && `${f.stages} stages`, f.timeLabel, f.level].filter(Boolean).join(' · ');
const html = [
  `<p><em>Draft made by ITGuy when this lesson shipped, from its notes page. Rewrite it in your voice (or delete this post) before publishing. Delete this line.</em></p>`,
  `<p>${inline(it.oneLiner || '')}</p>`,
  paras(secs['what it is']),
  secs['why i built it'] ? `<h2>Why I built it</h2>\n${paras(secs['why i built it'])}` : (it.why ? `<p>${inline(it.why)}</p>` : ''),
  secs['what it covers'] ? `<h2>What it covers</h2>\n${paras(secs['what it covers'])}` : '',
  secs['for'] || f.for ? `<p><strong>For:</strong> ${inline(secs['for'] || f.for)}</p>` : '',
  tiles ? `<p>${esc(tiles)}</p>` : '',
  `<p><a href="${it.url}">Open ${esc(it.name)}</a> · <a href="${make}">Notes on ayebee.online</a></p>`,
].filter(Boolean).join('\n');
const post = {
  title: name, slug, status: 'draft', custom_excerpt: (it.oneLiner || '').slice(0, 300),
  feature_image: `${reg.site.url.replace(/\/$/, '')}/og/${slug}.png`,
  tags: [{ name: 'AyeBee Lessons' }, { name: '#lesson-autodraft' }], html,
};
if (DRY) { console.log(JSON.stringify({ posts: [post] }, null, 2)); process.exit(0); }

function token() {
  const [id, secret] = (process.env.GHOST_ADMIN_KEY || '').split(':');
  if (!id || !secret) throw new Error(`GHOST_ADMIN_KEY not set (looked in the environment and ${envFile})`);
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'HS256', typ: 'JWT', kid: id }), body = b64({ iat: now, exp: now + 300, aud: '/admin/' });
  return `${head}.${body}.${createHmac('sha256', Buffer.from(secret, 'hex')).update(`${head}.${body}`).digest('base64url')}`;
}
async function ghost(path, init = {}) {
  const base = (process.env.GHOST_URL || '').replace(/\/$/, '');
  if (!base) throw new Error('GHOST_URL not set');
  const r = await fetch(`${base}/ghost/api/admin${path}`, { ...init, signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Ghost ${token()}`, 'Content-Type': 'application/json', 'Accept-Version': 'v5.0', ...(init.headers || {}) } });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
const found = await ghost(`/posts/?filter=${encodeURIComponent(`slug:${slug}`)}&limit=1&fields=id,slug,status,url`);
if (found.status >= 300) { console.error(`Ghost answered ${found.status}: ${JSON.stringify(found.data).slice(0, 300)}`); process.exit(1); }
if (found.data.posts?.length) { const p = found.data.posts[0]; console.log(`ayebee.me already has a post "${p.slug}" (${p.status}); left alone.`); process.exit(0); }
const made = await ghost('/posts/?source=html', { method: 'POST', body: JSON.stringify({ posts: [post] }) });
if (made.status >= 300) { console.error(`Ghost answered ${made.status}: ${JSON.stringify(made.data).slice(0, 400)}`); process.exit(1); }
const p = made.data.posts[0];
console.log(`draft created on ayebee.me: "${p.title}" (${p.status}). Edit: ${process.env.GHOST_URL.replace(/\/$/, '')}/ghost/#/editor/post/${p.id}`);
