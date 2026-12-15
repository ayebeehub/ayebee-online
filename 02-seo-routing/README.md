# Item 2: search markup, robots and sitemaps, routing and redirects

Everything here is generated from `../registry.json` plus `config.json`. Add or change a thing in the
registry, run `node build.mjs`, copy the outputs. Nothing in `out/` is hand-edited.

```
node build.mjs                            # Node 18+, no npm install
node build.mjs --episodes episodes.json   # once the YouTube feed is parsed at build time
```

## What is in the folder

| Path | What it is | Where it goes |
|---|---|---|
| `lib/registry.mjs` | Loads and validates the registry, derives URLs, order, box membership, cutover state | Astro project, `src/seo/lib/` |
| `lib/jsonld.mjs` | JSON-LD graph + title/description/canonical/robots for every page kind | Astro project, `src/seo/lib/` |
| `astro/SeoHead.astro` | One component for every page head: title, meta, OG, JSON-LD | Astro `src/components/` |
| `config.json` | Cutover switches, app ports, schema categories, logo path | Astro project, `src/seo/` |
| `out/jsonld/*.json` | Reference graph for every apex page and the Lessons home | Review only (the build calls the lib) |
| `out/jsonld/product/<slug>.json` | Graph to paste into each live product's own `<head>` | Each app, during its base-path rework |
| `out/sites/<host>/` | `robots.txt`, sitemaps, and 404s for tools./lab. | `/docker/static-ayebeeonline/sites/<host>/` |
| `out/nginx/apex-redirects.conf` | Registry-driven apex redirects | `/docker/static-ayebeeonline/apex-redirects.conf` |
| `out/traefik/ayebee-online-redirects.yml` | Legacy ayebee.xyz 301s, Traefik file provider | Traefik's dynamic config directory |
| `out/traefik/redirect-labels.txt` | Same redirects as Docker labels | Only if Traefik has no file provider |
| `out/traefik/apps/<slug>.labels.yml` | New-path router for each app that moves | That app's compose file |
| `out/redirect-map.csv` | Every old to new mapping and its state | Reference |
| `deploy/` | Compose file and nginx config for the one static container | `/docker/static-ayebeeonline/` |

## How the four hosts are served

One nginx container (`static-ayebeeonline`) answers for all four hosts. Each app keeps its own container
and claims its folder with a higher-priority Traefik path router.

| Request | Handled by | Traefik priority |
|---|---|---|
| `ayebee.online/*` | static container, Astro build | default |
| `www.ayebee.online/*` | static container, 301 to apex | default |
| `tools.ayebee.online/abass/*`, `/seemymoney/*` | that tool's own container | 100 |
| `lab.ayebee.online/see1day/*`, `/blrnow/*` | that experiment's own container | 100 |
| `lessons.ayebee.online/*` | static container: Lessons home at `/`, every lesson as a folder of `/docker/ayebee-lessons/` (shared hosting since 22 Nov) | 50 (outranks the pre-kit lessons container) |
| any other path on tools./lab. | static container (robots, sitemap, root 301s, 404) | 10 |
| old `*.ayebee.xyz` addresses | Traefik redirect, no container | 10000 |

Priorities are set explicitly because Traefik's default is rule length. Left on default, a catch-all with a
long rule could outrank an app, and a redirect could tie with the old app's identical `Host()` rule.

Path routers use `Path(/abass) || PathPrefix(/abass/)`, not `PathPrefix(/abass)`. The bare prefix would
also capture `/abass-anything`.

## Markup decisions

- **Shared @ids across hosts.** `#org`, the Person `@id` on agnishwarbanerjee.info, and one
  `https://ayebee.online/make/<slug>/#thing` per item. The slug page, the Lessons home and the product's own
  head all describe the same node, so search engines merge them instead of seeing three things.
- **Types:** Organization + Person + WebSite on every page; CollectionPage + ItemList on home, shelves, box
  pages and the Lessons home; ItemPage + Course (lessons), WebApplication (tools, experiments) or
  CreativeWorkSeries + VideoObject (talks) on slug pages; BreadcrumbList on everything below the shelf;
  AboutPage and ContactPage where they belong.
- **Building items** get `creativeWorkStatus: "In development"` and no `url`, so nothing advertises an
  address that 404s.
- **Moving items** use the address that works today (`legacyUrls[0]`) until their cutover is switched on,
  then flip to the new URL. Use `currentUrl` from `lib/registry.mjs` for the "Open it" buttons too.
- **`index: false` (SeeMyMoney)** keeps the product out of search with an `X-Robots-Tag: noindex` header on
  its router. Its slug page stays indexed, because that page is the one that explains it runs on dummy data.
  robots.txt does not Disallow it: a blocked URL cannot be seen to carry noindex and can still be indexed
  from links.
- **robots.txt is open to every crawler**, AI answer engines included, since the brief wants GEO.
  Only `/api/` (the contact endpoint) is disallowed on the apex.
- **Sitemaps:** apex has a sitemap index covering every page the site builds (slug pages for building items
  included, as pre-launch homes). Each subdomain lists only live, indexable products that have actually
  moved. `/services/` and `/make/ayebee-talks/` are never listed.
- **Titles** follow the brief, `·` only: `ImaGen: Image generation with local models, in twelve interactive stages · AyeBee Online`.

## Deploy

**0. Preflight on the VPS** (two facts the kit cannot see from here)
```
docker inspect traefik-d9zg-traefik-1 --format '{{.Config.Image}} {{json .Args}}'
```
- Image tag: rules here are valid on both Traefik v2 and v3.
- If the args include `--providers.file.directory=` or `--providers.file.filename=`, use the YAML
  file. If not, either add `--providers.file.directory=/etc/traefik/dynamic --providers.file.watch=true`
  plus a volume, or paste `redirect-labels.txt` under the static container's labels.
- Check that the `web` entrypoint redirects HTTP to HTTPS globally. The routers here only listen on
  `websecure`.

**1. DNS.** A records for `ayebee.online`, `www`, `lessons`, `tools` and `lab` to `194.164.148.241`
(or one `*.ayebee.online` wildcard plus the apex). Add the Search Console TXT record at the same time.

**2. Static container.**
```
/docker/static-ayebeeonline/
  docker-compose.yml        deploy/docker-compose.yml
  default.conf              deploy/nginx/default.conf
  security-headers.conf     deploy/nginx/security-headers.conf
  apex-redirects.conf       out/nginx/apex-redirects.conf
  sites/ayebee.online/            Astro dist (with out/sites/ayebee.online/* copied into Astro's public/)
  sites/lessons.ayebee.online/    Lessons home build + out/sites/lessons.ayebee.online/*
  sites/tools.ayebee.online/      out/sites/tools.ayebee.online/*
  sites/lab.ayebee.online/        out/sites/lab.ayebee.online/*
```
`docker compose up -d`, then check `curl -sI https://tools.ayebee.online/` gives a 301 to `/tools/`.

**3. Redirect file.** Copy `out/traefik/ayebee-online-redirects.yml` into Traefik's dynamic directory.
With every cutover off it defines nothing, so it is safe to place now.

**4. Per-app cutover**, in ship order (rentagpu, imagen, see1day, blrnow, seemymoney, abass):
1. Rework the app to serve every page and asset under its new base path
2. Add the labels from `out/traefik/apps/<slug>.labels.yml` to its compose service, keep the old ones,
   `docker compose up -d`
3. Paste `out/jsonld/product/<slug>.json` (minus `_meta`) into its head, and the title/robots from `_meta`
4. Confirm the new URL returns 200 with assets loading
5. Set `"cutover": { "<slug>": true }` in `config.json`, run `node build.mjs`
6. Copy the new redirects YAML (hot-reloads), the new subdomain sitemap, and rebuild the apex so its
   JSON-LD and buttons point at the new URL
7. `curl -sI https://<old-host>/some/path?x=1` must give 301 to the same path and query on the new URL
8. After a week of clean logs, remove the app's old `Host(*.ayebee.xyz)` labels. Keep the redirect router
   for at least a year: it also keeps the old host's certificate renewing

ImaGen: switch on `legacyHostFallbacks` for `lessons.ayebee.xyz` at the same time, so its root and stray
paths land on the new Lessons home.

**5. Search Console.** One Domain property for `ayebee.online` covers all four hosts. Submit
`ayebee.online/sitemap-index.xml` and the three subdomain `sitemap.xml` files. The Change of Address tool
does not apply (these are path moves, not root-to-root moves); the 301s do the work.

**6. Verify.** Schema.org validator and Google Rich Results Test on `/`, `/make/imagen/`, `/box/hands-on-ai/`
and `/talks/`; `curl` every row of `redirect-map.csv`.

## Registry gaps that change the output

| Gap | Effect until filled |
|---|---|
| `launched` / `updated` null on every item | No `lastmod` in sitemaps, no dates in markup |
| `art.cover` / `art.shot` null | No `image` in markup; OG falls back to the logo |
| Logo file at `config.json > assets.logo` | Organization logo 404s; needs a 112px+ square PNG |
| `facts.time`, `facts.level` | Course markup omits them; `time` must be ISO 8601 (`PT45M`) |
| `index: null` on Budgetio | Treated as indexable once live; set it explicitly before launch |

Optional field the generator already reads: `sitemapPaths` on an item (e.g. `["stage-1/", "stage-2/"]`)
adds a multi-page lesson's inner pages to its host sitemap.

## Calls I made that you may want to reverse

- **ayebee.xyz apex redirects to agnishwarbanerjee.info/**, per the 27 Oct direction, not to ayebee.online as
  the September plan said. It ships switched off (`legacyApex.enabled`).
- **`/make/ayebee-talks/` 301s to `/talks/`** so the series does not have two competing pages.
- **`ayebee.online/lessons/` 301s to the Lessons home**, since the brief says there is no apex Lessons page.
- **Organization has no `sameAs`.** The registry's profiles are the person's, so they sit on the Person node.
- **No `offers` or "free" claims on Courses.** Google's Course rich result wants them; add once you confirm
  the lessons stay free.
- **`applicationCategory` values** in `config.json` are my defaults.

Added 30 Oct: `llms.txt` for the apex and Lessons hosts, and robots.txt for agnishwarbanerjee.info, ayebee.me and
ayebee.xyz (`out/other-domains/`, each file says where it goes). The `/api/` router and `bar.js` live in `03-site/`
(the compose file here now includes the `api` service).
