# Item 5: base-path checklist, per app

Each of the six moving apps works today at the root of its own host (`abass.ayebee.xyz/`). After the move it
answers under a folder (`tools.ayebee.online/abass/`). Traefik forwards the full path (`/abass/...`) and does
**not** strip the prefix, so the app itself has to serve every page, asset, API call and link under that folder.

Do one app at a time, in ship order. Never flip its `cutover` switch until step 6 passes.

| No. | App | New base path | Known stack | Likely effort |
|---|---|---|---|---|
| 001 | Rent a GPU | `lessons.ayebee.online/rentagpu/` | Static export (originally built with ChatGPT's site builder) | Small: relative URLs |
| 002 | ImaGen | `lessons.ayebee.online/self-hosted-image-generation/` | Interactive HTML, lives under `/image-generation/` on lessons.ayebee.xyz | Small: `/image-generation/` paths become `/self-hosted-image-generation/` |
| 003 | See1Day | `lab.ayebee.online/see1day/` | Browser game, stack unconfirmed | Check |
| 004 | BLR Now | `lab.ayebee.online/blrnow/` | Stack unconfirmed; has a data fetch (conditions, headlines) | Check API calls |
| 005 | SeeMyMoney | `tools.ayebee.online/seemymoney/` | Next.js demo of AB NWT (Postgres, iron-session) | Medium: `basePath` + cookie path |
| 006 | ASS Screener | `tools.ayebee.online/abass/` | Stack unconfirmed | Check |

Fill in the "Known stack" column for 003, 004 and 006 when each is opened (`docker inspect`, or the repo).

---

## Step 1. Find every root-relative reference

Run inside the app's source (or its built output for a static site):

```bash
grep -rnE '(src|href|action|url\()\s*=?\s*["'"'"'(]?/[^/]' --include='*.html' --include='*.css' --include='*.js' \
  --include='*.jsx' --include='*.tsx' --include='*.ts' --include='*.json' --include='*.webmanifest' . \
  | grep -v node_modules | grep -v '^\./\.next'
grep -rnE 'fetch\(\s*["'"'"'`]/|axios\.[a-z]+\(\s*["'"'"'`]/|new WebSocket\(|navigator\.serviceWorker\.register' . | grep -v node_modules
```

Every hit that starts with a single `/` (for example `/app.js`, `/api/rates`, `url(/img/x.png)`) breaks under a
folder. Protocol-relative `//cdn...` and full `https://` URLs are fine.

## Step 2. Fix by stack

**Plain static HTML/CSS/JS (Rent a GPU, ImaGen, likely See1Day)**
- Change root-relative paths to relative ones: `/app.js` to `app.js`, `/img/x.png` to `img/x.png`
  (from a page one folder deep, `../img/x.png`). Relative URLs keep working on both the old and the new host,
  which makes rollback free.
- If there are many pages and many paths, add `<base href="/rentagpu/">` in every `<head>` instead, then make
  paths relative. Note that `<base>` also changes in-page anchors (`href="#stage-3"` becomes
  `/rentagpu/#stage-3`), which only matters if a page links to its own anchors with bare `#` links.
- nginx inside the app container: the files must sit at `<root>/rentagpu/...`, or use
  `location /rentagpu/ { alias /usr/share/nginx/html/; }`. Note: `alias` needs the trailing slash on both sides.
- `fetch('/data/prices.json')` becomes `fetch('data/prices.json')` or `fetch(new URL('data/prices.json', document.baseURI))`.

**Rent a GPU and ImaGen:** `08-launch/move-lesson.sh <slug>` does steps 1 to 5 for static lessons (it calls
`04-lessons/prepare-lesson.mjs`, which rewrites `/x` to `/rentagpu/x` and `/image-generation/x` to
`/self-hosted-image-generation/x` in HTML and CSS, and lists paths built in JavaScript for a human).

**Next.js (SeeMyMoney)**
```js
// next.config.js
module.exports = { basePath: '/seemymoney', assetPrefix: '/seemymoney', trailingSlash: true };
```
- `basePath` rewrites `<Link>`, `router.push` and `/_next/` assets automatically. It does **not** rewrite
  plain `<a href="/x">`, `<img src="/x">` (use `next/image` or prefix), or `fetch('/api/x')` in client code:
  prefix those with `process.env.NEXT_PUBLIC_BASE_PATH` or a small helper.
- iron-session: set the cookie `path` to `/seemymoney` so it does not leak to sibling apps on tools.ayebee.online,
  and check the cookie `domain` is unset (host-only).
- Any `redirect('/login')` in middleware or server actions needs the base path too (Next adds it for
  `NextResponse.redirect(new URL('/login', req.url))` only when you use `req.nextUrl.clone()`; test it).
- Rebuild the image. `basePath` is baked in at build time.

**Vite / React / Vue SPA (check for 003, 004, 006)**
- Vite: `base: '/abass/'` in `vite.config`. React Router: `<BrowserRouter basename="/abass">`.
  Vue Router: `createWebHistory('/abass/')`.
- SPA fallback in the container's nginx: `location /abass/ { try_files $uri $uri/ /abass/index.html; }`.

**Node/Express or Python backend with its own routes (check for 004 BLR Now, 006 ASS)**
- Mount the app under the prefix: Express `app.use('/abass', router)`; FastAPI `root_path='/abass'` (or mount);
  Flask `APPLICATION_ROOT` plus a prefix middleware.
- Or, if the backend cannot easily change, strip the prefix in Traefik for that app only:
  ```
  - "traefik.http.middlewares.abo-abass-strip.stripprefix.prefixes=/abass"
  - "traefik.http.routers.abo-abass.middlewares=abo-abass-strip"
  ```
  The backend then sees `/` again, but every URL it **emits** (links, redirects, asset paths, cookies) is still
  wrong unless they are relative. Strip-prefix fixes inbound requests only. Prefer making the app prefix-aware.

## Step 3. Things that break quietly

- [ ] `manifest.webmanifest`: `start_url` and `scope` must be `/abass/`
- [ ] Service worker: registered with `{ scope: '/abass/' }` from a file under `/abass/`; old SW on the old host
      can keep serving stale pages, so bump its version
- [ ] `og:url`, `og:image`, `<link rel="canonical">`: point at the new URL (paste `_meta` from
      `02-seo-routing/out/jsonld/product/<slug>.json`)
- [ ] Hardcoded `https://<old-host>` anywhere in source: `grep -rn 'ayebee.xyz' .`
- [ ] CORS allow-lists on any API the app calls: add the new origin (`https://tools.ayebee.online`)
- [ ] `localStorage` and cookies are per-origin, so users lose saved state on the move (acceptable for demos;
      mention it in the log entry for anything with saved state)
- [ ] Links to its own root (`href="/"` for "home") now go to tools.ayebee.online/, which 301s to the apex Tools
      shelf. Change to `href="./"` or `/abass/`
- [ ] The shared AyeBee bar: add `<script src="https://ayebee.online/bar.js" data-slug="abass" defer></script>`
      before `</body>` (see `03-site/README.md`)

## Step 4. Test locally under the prefix before touching Traefik

```bash
# from the app's built output folder: serve it under /abass/ on localhost:8088
mkdir -p /tmp/bp && rm -rf /tmp/bp/abass && cp -r . /tmp/bp/abass
docker run --rm -p 8088:80 -v /tmp/bp:/usr/share/nginx/html:ro nginx:1.27-alpine
# then open http://localhost:8088/abass/ with devtools Network tab open: zero 404s allowed
```
For apps with a backend, run the container with the new labels on a throwaway router
(`Host(\`tools.ayebee.online\`) && PathPrefix(\`/abass-test/\`)`) or simply test on the real path before the 301
exists: the new URL can be live while the old host keeps working.

## Step 5. Go live on the new path (old host untouched)

Add the labels from `02-seo-routing/out/traefik/apps/<slug>.labels.yml`, keep the old ones,
`docker compose up -d`. Both addresses now work.

## Step 6. Verify (all must pass before the 301)

Run `verify.sh <new-url>` from this folder on the VPS:
```bash
./verify.sh https://tools.ayebee.online/abass/
```
It checks: 200 on the page, every `src`/`href` asset on that page returns 200 under the new base, no
`ayebee.xyz` references in the HTML, canonical points at the new URL, and (for SeeMyMoney) the
`X-Robots-Tag: noindex` header is present.

Then click through every page by hand once, devtools open, Network filtered to 4xx.

## Step 7. Cut over

Back to `02-seo-routing/README.md` deploy step 4.5 onward: flip `cutover.<slug>` to true, run the site build,
copy the redirects YAML, curl the old URL with a path and query.

---

### Per-app record (fill in as you go)

| App | Stack confirmed | Root-relative refs found | Fixed how | Local test | Live on new path | verify.sh | Cutover on |
|---|---|---|---|---|---|---|---|
| Rent a GPU | | | | | | | |
| ImaGen | | | | | | | |
| See1Day | | | | | | | |
| BLR Now | | | | | | | |
| SeeMyMoney | | | | | | | |
| ASS Screener | | | | | | | |
