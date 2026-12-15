// ayebee.online/api : contact form + "tell me when it ships" waitlist. Node 22, zero dependencies.
//
//   POST /api/contact   name, email, topic, message, website (honeypot), t (form render time), page
//                       -> ntfy push (and an email, if NTFY_EMAIL is set and ntfy has SMTP configured)
//   POST /api/waitlist  email, slug, website, t
//                       -> Ghost member on ayebee.me with label waitlist-<slug>, no newsletters
//   GET  /api/health    -> 200 "ok"
//
// Answers JSON when the request asks for it (the site's fetch does); otherwise a tiny HTML page,
// so the forms still work with JavaScript off.
//
// Environment (api/.env):
//   NTFY_URL          full topic URL, e.g. https://ntfy.ayebee.xyz/ayebee-contact   (required for contact)
//   NTFY_TOKEN        ntfy access token, if the topic is protected                    (optional)
//   NTFY_EMAIL        address ntfy should also email                                   (optional)
//   GHOST_URL         https://ayebee.me                                                (required for waitlist)
//   GHOST_ADMIN_KEY   Ghost Admin API key "id:secret" from a custom integration        (required for waitlist)
//   ALLOWED_SLUGS     comma list; defaults to the building items baked in below
//   PORT              default 8080
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';

const PORT = Number(process.env.PORT || 8080);
const ORIGIN = 'https://ayebee.online';
const SLUGS = new Set((process.env.ALLOWED_SLUGS || 'personal-privacy,personal-finance,budgetio,investing-basics,personal-cloud,basic-agentic').split(',').map(s => s.trim()).filter(Boolean));
const TOPICS = new Set(['Feedback', 'Collaboration', 'Something else']);
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const MIN_FILL_MS = 3000;            // a human takes longer than this to fill a form
const MAX_BODY = 20_000;

// ---------- tiny per-IP rate limit: 5 posts per 10 minutes ----------
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 10 * 60_000;
  const list = (hits.get(ip) || []).filter(t => now - t < win);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < win)) hits.delete(k);
  return list.length > 5;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function parse(req, raw) {
  const type = req.headers['content-type'] || '';
  if (type.includes('application/json')) { try { return JSON.parse(raw); } catch { return {}; } }
  return Object.fromEntries(new URLSearchParams(raw));
}
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const wantsJson = req => (req.headers.accept || '').includes('application/json');

function reply(req, res, status, ok, message) {
  if (wantsJson(req)) {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(ok ? { ok: true } : { ok: false, error: message }));
  }
  const back = (req.headers.referer || '').startsWith(ORIGIN) ? req.headers.referer : ORIGIN + '/';
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>AyeBee Online</title>
<body style="font:18px/1.5 system-ui,sans-serif;background:#E4E1DB;color:#22201C;margin:0;padding:15vh 16px;text-align:center">
<p>${ok ? message : 'That did not go through. ' + message}</p><p><a href="${back}" style="color:#22201C">Back to where you were</a></p></body>`);
}

// a bot that filled the honeypot or submitted instantly gets a cheerful "ok" and nothing happens
function isBot(f) {
  if (f.website) return true;
  const t = Number(f.t);
  return !t || Date.now() - t < MIN_FILL_MS || Date.now() - t > 24 * 3600_000;
}

// ---------- ntfy ----------
async function ntfy({ title, body, tags, click }) {
  if (!process.env.NTFY_URL) throw new Error('NTFY_URL not set');
  const h = { Title: title, Tags: tags, Markdown: 'no' };
  if (click) h.Click = click;
  if (process.env.NTFY_TOKEN) h.Authorization = `Bearer ${process.env.NTFY_TOKEN}`;
  if (process.env.NTFY_EMAIL) h.Email = process.env.NTFY_EMAIL;
  const r = await fetch(process.env.NTFY_URL, { method: 'POST', headers: h, body, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`ntfy ${r.status}`);
}

// ---------- Ghost Admin API ----------
function ghostToken() {
  const [id, secret] = (process.env.GHOST_ADMIN_KEY || '').split(':');
  if (!id || !secret) throw new Error('GHOST_ADMIN_KEY not set');
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'HS256', typ: 'JWT', kid: id });
  const body = b64({ iat: now, exp: now + 300, aud: '/admin/' });
  const sig = createHmac('sha256', Buffer.from(secret, 'hex')).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}
async function ghost(path, init = {}) {
  const base = (process.env.GHOST_URL || '').replace(/\/$/, '');
  if (!base) throw new Error('GHOST_URL not set');
  const r = await fetch(`${base}/ghost/api/admin${path}`, {
    ...init,
    headers: { Authorization: `Ghost ${ghostToken()}`, 'Content-Type': 'application/json', 'Accept-Version': 'v5.0', ...(init.headers || {}) },
    signal: AbortSignal.timeout(10000),
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}
async function addToWaitlist(email, slug) {
  const label = `waitlist-${slug}`;
  const found = await ghost(`/members/?filter=${encodeURIComponent(`email:'${email.replace(/'/g, "\\'")}'`)}&limit=1`);
  const member = found.data?.members?.[0];
  if (member) {
    const labels = (member.labels || []).map(l => ({ name: l.name }));
    if (labels.some(l => l.name === label)) return 'already';
    const up = await ghost(`/members/${member.id}/`, { method: 'PUT', body: JSON.stringify({ members: [{ labels: [...labels, { name: label }] }] }) });
    if (up.status >= 300) throw new Error(`ghost update ${up.status}`);
    return 'updated';
  }
  // new member: labelled, and subscribed to no newsletters, so the only email they get is the launch one
  const made = await ghost('/members/', { method: 'POST', body: JSON.stringify({ members: [{ email, labels: [{ name: label }], newsletters: [] }] }) });
  if (made.status >= 300) throw new Error(`ghost create ${made.status} ${JSON.stringify(made.data?.errors?.[0]?.message || '')}`);
  return 'created';
}

// ---------- server ----------
createServer(async (req, res) => {
  const url = new URL(req.url, ORIGIN);
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  try {
    if (req.method === 'GET' && url.pathname === '/api/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    if (req.method !== 'POST' || !['/api/contact', '/api/waitlist'].includes(url.pathname)) {
      res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found');
    }
    const origin = req.headers.origin;
    if (origin && origin !== ORIGIN) return reply(req, res, 403, false, 'Wrong origin.');
    if (limited(ip)) return reply(req, res, 429, false, 'Too many messages from here; try again in a few minutes.');
    const f = parse(req, await readBody(req));
    if (isBot(f)) return reply(req, res, 200, true, 'Got it.');

    if (url.pathname === '/api/contact') {
      const name = clean(f.name, 120), email = clean(f.email, 200), message = clean(f.message, 5000);
      const topic = TOPICS.has(f.topic) ? f.topic : 'Something else';
      if (!name || !EMAIL_RE.test(email) || message.length < 2) return reply(req, res, 400, false, 'A field is missing or the email looks wrong.');
      await ntfy({
        title: `AyeBee Online: ${topic} from ${name}`,
        tags: 'envelope',
        body: `${message}\n\nFrom: ${name} <${email}>\nPage: ${clean(f.page, 200) || '/'}`,
        click: `mailto:${email}`,
      });
      console.log(new Date().toISOString(), 'contact', topic, email);
      return reply(req, res, 200, true, 'Got it. I read every one of these, usually with tea.');
    }

    // waitlist
    const email = clean(f.email, 200).toLowerCase(), slug = clean(f.slug, 60);
    if (!EMAIL_RE.test(email)) return reply(req, res, 400, false, 'That email address does not look right.');
    if (!SLUGS.has(slug)) return reply(req, res, 400, false, 'That one is not taking sign-ups.');
    const result = await addToWaitlist(email, slug);
    console.log(new Date().toISOString(), 'waitlist', slug, result);
    ntfy({ title: `Waitlist: ${slug}`, tags: 'bell', body: `${email} (${result})` }).catch(() => {});
    return reply(req, res, 200, true, "You're on the list. One email when it ships, and that's the lot.");
  } catch (err) {
    console.error(new Date().toISOString(), url.pathname, err.message);
    return reply(req, res, 502, false, 'Something on my side broke. Try again in a minute.');
  }
}).listen(PORT, () => console.log(`ayebee-online api on :${PORT}`));
