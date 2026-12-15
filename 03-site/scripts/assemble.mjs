// Turns dist/ + the SEO kit's out/ into release/, laid out exactly like /docker/static-ayebeeonline/ on the VPS:
//
//   release/
//     docker-compose.yml  default.conf  security-headers.conf  apex-redirects.conf  lessons-redirects.conf
//     api/server.mjs  api/.env.example
//     sites/ayebee.online/          Astro build + robots.txt, sitemaps, llms.txt
//     sites/lessons.ayebee.online/  Lessons home + 404 + fonts + robots.txt, sitemap, llms.txt
//     sites/tools.ayebee.online/    robots.txt, sitemap.xml, 404.html
//     sites/lab.ayebee.online/      robots.txt, sitemap.xml, 404.html
//     traefik/ayebee-online-redirects.yml   (goes to Traefik's dynamic config dir, not this folder)
//
// Deploy = copy release/ over /docker/static-ayebeeonline/ (keep api/.env), then `docker compose up -d`.
import { cpSync, rmSync, mkdirSync, existsSync, renameSync, readdirSync, statSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const KIT = '..';
const OUT = join(KIT, '02-seo-routing', 'out');
const DEPLOY = join(KIT, '02-seo-routing', 'deploy');
const R = 'release';
const S = join(R, 'sites');
rmSync(R, { recursive: true, force: true });
mkdirSync(S, { recursive: true });

const apex = join(S, 'ayebee.online');
const lessons = join(S, 'lessons.ayebee.online');

// apex: everything Astro built except the Lessons home
cpSync('dist', apex, { recursive: true });
rmSync(join(apex, 'lessons-home'), { recursive: true, force: true });
cpSync(join(OUT, 'sites', 'ayebee.online'), apex, { recursive: true });

// lessons host: the Lessons home, its 404, fonts, and the kit's robots/sitemap/llms
mkdirSync(lessons, { recursive: true });
cpSync(join('dist', 'lessons-home', 'index.html'), join(lessons, 'index.html'));
if (existsSync(join('dist', 'lessons-home', '404', 'index.html'))) cpSync(join('dist', 'lessons-home', '404', 'index.html'), join(lessons, '404.html'));
cpSync(join('dist', 'fonts'), join(lessons, 'fonts'), { recursive: true });
cpSync(join(OUT, 'sites', 'lessons.ayebee.online'), lessons, { recursive: true });

// tools. and lab.: kit output only
for (const h of ['tools.ayebee.online', 'lab.ayebee.online']) cpSync(join(OUT, 'sites', h), join(S, h), { recursive: true });

// bar.js: Astro writes endpoints as files already; normalise if it made a folder
const barDir = join(apex, 'bar.js');
if (existsSync(barDir) && statSync(barDir).isDirectory()) {
  renameSync(join(barDir, 'index.html'), join(apex, 'bar.js.tmp'));
  rmSync(barDir, { recursive: true });
  renameSync(join(apex, 'bar.js.tmp'), join(apex, 'bar.js'));
}

// container config
cpSync(join(DEPLOY, 'docker-compose.yml'), join(R, 'docker-compose.yml'));
cpSync(join(DEPLOY, 'nginx', 'default.conf'), join(R, 'default.conf'));
cpSync(join(DEPLOY, 'nginx', 'security-headers.conf'), join(R, 'security-headers.conf'));
cpSync(join(OUT, 'nginx', 'apex-redirects.conf'), join(R, 'apex-redirects.conf'));
cpSync(join(OUT, 'nginx', 'lessons-redirects.conf'), join(R, 'lessons-redirects.conf'));
mkdirSync(join(R, 'api'), { recursive: true });
cpSync(join('api', 'server.mjs'), join(R, 'api', 'server.mjs'));
cpSync(join('api', '.env.example'), join(R, 'api', '.env.example'));
mkdirSync(join(R, 'traefik'), { recursive: true });
cpSync(join(OUT, 'traefik', 'ayebee-online-redirects.yml'), join(R, 'traefik', 'ayebee-online-redirects.yml'));

// world-readable everywhere: nginx runs as an unprivileged user, and rsync -a carries permissions to the VPS
(function open(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { chmodSync(p, 0o755); open(p); } else chmodSync(p, 0o644); } })(R);

const count = d => readdirSync(d, { recursive: true }).filter(f => statSync(join(d, f)).isFile()).length;
for (const h of readdirSync(S)) console.log(`release/sites/${h}: ${count(join(S, h))} files`);
console.log('release/ ready: copy it over /docker/static-ayebeeonline/ (keep api/.env), then docker compose up -d');
