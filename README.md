# AyeBee Online — the shelf

**Live:** [ayebee.online](https://ayebee.online/) · **Lessons:** [lessons.ayebee.online](https://lessons.ayebee.online/) · **Tools:** [/tools/](https://ayebee.online/tools/) · **Experiments:** [/lab/](https://ayebee.online/lab/)

Everything Agnishwar Banerjee ("AB" / AyeBee) makes, on one shelf: interactive lessons, small tools and experiments. Each thing gets a number when it ships; the outlined ones are still on the workbench. Built in Bengaluru and hosted on a server AB looks after himself.

This repository is the **source of the site** — the registry that describes every item, the Astro app that renders it, the SEO/routing generator, and the lesson-shipping tooling. It is not a mirror of the served HTML: the HTML is generated from what is in here.

---

## Screenshots (live site, December 2026)

| | |
|---|---|
| ![Homepage shelf](docs/screenshots/01-home-shelf.png) | **The shelf** — `ayebee.online/`. Four shelves, one page: lessons as book spines and box sets, tools as devices, experiments as cartridges, talks as tapes. |
| ![Tools shelf](docs/screenshots/02-tools-shelf.png) | **Tools** — `ayebee.online/tools/`. Live tools plus the ones still being built. |
| ![Experiments shelf](docs/screenshots/03-lab-shelf.png) | **Experiments** — `ayebee.online/lab/`. |
| ![Item page](docs/screenshots/04-item-page-itguy.png) | **An item page** — `ayebee.online/make/itguy/`. The whole shelf it belongs to across the top, then what it is, why it was built, and what it does — with the side rail pinned beside the text. |
| ![Lessons home](docs/screenshots/05-lessons-home.png) | **Lessons home** — `lessons.ayebee.online/`. The index of every interactive lesson. |

Screenshots are full-page captures at 1440 px wide, taken from the live production site (refreshed 19 December 2026).

---

## What the site is

A single shelf with four sections, all driven by one data file:

- **Lessons** — interactive, self-contained guides (AI, personal finance, investing, owning your data, inner work). Grouped into five box sets; each lesson is its own folder on the lessons host.
- **Tools** — things AB needed and could not find, so he built them. Most run on their own hostname; four recent builds are documented on their page alone, with no separate app behind them.
- **Experiments** — small things built mainly to see whether they would work.
- **Talks** — the AyeBee Talks YouTube series, pulled from the channel feed.

Current inventory: **27 registry items** — 9 live lessons + 4 in progress, 7 live tools + 1 in progress, 5 live experiments, 1 talk series — across **5 box sets**. Six of the tools and experiments are **notes-only**: the page is the whole thing.

The site deliberately counts only what is finished: the homepage totals say "9 live lessons", never "13 lessons".

### Notes-only items

Six registry entries — `itguy`, `wegro`, `prospect-call-intelligence`, `prd-gtm`, `equity-analysis`, `ecommerce-automation` — describe work that has no separate app to open. They carry `"notesOnly": true`, which changes three things and nothing else:

- the shelf card offers only **The notes** (no "Open it" / "Play it", and no fallback to the waitlist button);
- the item page has no open CTA — its closer points at `/contact/`;
- the page's top half shows the **whole shelf** the item belongs to, wrapped on wide screens and scrollable on phones, every card linking to its own page.

Everything else about them is a normal item: registry entry, content file, bespoke card art, glyph and share card.

---

## How it operates

```
registry.json  ──┐
                 ├─► 02-seo-routing/build.mjs ──► out/ (JSON-LD, robots, sitemaps, llms.txt, 301 map)
03-site/ (Astro) ┘                                        │
        │                                                 │
        ├─ scripts/copy-fonts.mjs ──► dist/fonts          │
        ├─ scripts/make-card-art.mjs ──► public/art/cards │
        └─ astro build ──► dist/                          │
                                                          ▼
                        scripts/assemble.mjs ──► release/  (laid out exactly like the server)
                                                          │
                                                          ▼
                    one nginx container, bind-mounted sites/, behind Traefik
```

**Hosts.** One nginx container serves all of them from a single bind-mounted `sites/` directory:

| Hostname | Serves |
|---|---|
| `ayebee.online` | the shelf: `/`, `/tools/`, `/lab/`, `/make/<slug>/`, `/box/<slug>/`, `/talks/`, `/log/`, `/about/`, `/contact/`, `/terms/` |
| `www.ayebee.online` | 301 → apex |
| `tools.ayebee.online` | 301 → `ayebee.online/tools/` |
| `lab.ayebee.online` | 301 → `ayebee.online/lab/` |
| `lessons.ayebee.online` | the Lessons home **and** every lesson body (separate mount, `/docker/ayebee-lessons/<slug>/`) |

**Static, by design.** Every page is HTML on disk. The only client JavaScript is the shelf island on the homepage (the hover/select card), the two form handlers, and the lesson engines themselves. CSS is inlined so pages copied to another host carry their own styles.

**Routing and TLS.** Traefik terminates TLS (Let's Encrypt) and routes by `Host()`; the legacy `.xyz` hostnames (`rentagpu.ayebee.xyz`, `lessons.ayebee.xyz/image-generation`) are 301s from Traefik's file provider into their new homes on the shelf. Machine-readable surface: `robots.txt` (including an explicit `Google-Extended` allow group), `sitemap-index.xml`, per-host sitemaps, `llms.txt`, and JSON-LD per page.

**Forms.** Contact and waitlist have visible forms and a small API service (`03-site/api/server.mjs`, Node, no dependencies). The backend is **parked**: the service is not started in production, so submissions are not delivered. The forms and the Terms page describe intent, not a working integration.

---

## How the shelves get populated

There is exactly one place to add a thing: `registry.json` at the repo root. The site, the SEO output and the item pages all read from it — they cannot disagree, because they share the same loader (`02-seo-routing/lib/registry.mjs`).

### 1. Add one object to `registry.json` → `items`

Every item carries the same keys:

```json
{
  "no": 17,
  "slug": "my-new-thing",
  "name": "My New Thing",
  "type": "tool",
  "box": null,
  "status": "live",
  "url": "https://mything.ayebee.online/",
  "legacyUrls": [],
  "index": true,
  "oneLiner": "90 characters or fewer, shown on the card.",
  "why": "140 characters or fewer, shown on the item page.",
  "colors": ["#2F5DA8", "#FFFFFF"],
  "art": { "glyph": "art/glyphs/my-new-thing.svg", "cover": null, "screen": null, "shot": null },
  "launched": "2026-12-15",
  "updated": "2026-12-15",
  "featured": false,
  "waitlist": false,
  "related": [],
  "facts": { "stages": null, "time": null, "level": null, "costsYou": null }
}
```

`type` is what puts it on a shelf — `site.shelves` maps types to sections:

| `type` | Shelf | Rendered as |
|---|---|---|
| `lesson` | Lessons (homepage + `lessons.ayebee.online`) | book spine, or a box set if `box` is set |
| `tool` | Tools (`/tools/`) | device |
| `experiment` | Experiments (`/lab/`) | cartridge |
| `talk` | Talks (`/talks/`) | tape |

`status` decides whether it is counted and how it is shown: `live` items are numbered and counted, `building` items appear as outlined "Coming soon" objects, `retired` items disappear from the shelves.

Two hard caps are enforced by the build, not by convention: `oneLiner` ≤ 90 characters and `why` ≤ 140. Exceeding either fails the build with `registry invalid: <slug>: …`.

### 2. Write the item's page copy — `03-site/content/<slug>.md`

`## What it is` becomes the page body. `## Why I built it`, `## For`, `## What I learned building it` and `## Closer` are optional and parsed case-insensitively from `## ` headings. Paragraphs, `- ` bullets, `**bold**` and `[links](url)` are supported. A missing file still builds a page, with placeholders.

### 3. Give it a glyph and, if it deserves one, a picture

- **Glyph** — add a keyed entry to the `GLYPHS` map in `03-site/src/lib/glyphs.mjs` (24 px grid, stroke). A slug with no entry does **not** fail the build; it silently falls back to a book glyph.
- **Card art** — `03-site/public/art/cards/<slug>.svg` is generated at build time from `src/lib/card-art.mjs`. A slug with no bespoke scene gets a generic scene (the glyph on a floating card). `colors[0]` is the card's background, the spine colour and the make-page strip — one field paints four surfaces.
- **Share card** — `/make/<slug>/` references `/og/<slug>.png`; generate it with `scripts/make-og.mjs`.

### 4. Build

```bash
cd 03-site
npm ci
npm run build:offline   # seo → fonts → art → astro build → assemble
```

`build:offline` never touches the network. `npm run build` additionally refreshes `data/episodes.json` from the YouTube channel feed — and because a failed fetch silently keeps the cached file, the offline build is the reproducible one.

The build writes `03-site/release/`, laid out exactly like the server:

```
release/
  docker-compose.yml  nginx/*.conf
  sites/ayebee.online/          Astro build + robots, sitemaps, llms.txt
  sites/lessons.ayebee.online/  Lessons home + 404 + fonts + robots, sitemap, llms.txt
  sites/tools.ayebee.online/    robots, sitemap, 404
  sites/lab.ayebee.online/      robots, sitemap, 404
  api/server.mjs  api/.env.example
  traefik/ayebee-online-redirects.yml
```

### 5. Ship

Deploying is replacing the two site directories on the server with the complete built trees (never a changed-files-only copy — the deployer syncs with `--delete`, so a partial tree deletes what it omits), then verifying:

- apex `200`, `/tools/` `200`, `/lab/` `200`, `lessons.ayebee.online/` `200`
- `www`, `tools.`, `lab.` each `301` to the right apex path
- the changed attribute is present in the served HTML, not just a `200`

**Lessons deploy before the shelf.** A lesson body lives in its own folder on the lessons mount; publishing the card first means a live card pointing at a 404.

---

## Repository layout

| Path | What it is |
|---|---|
| `registry.json` | **Source of truth.** Every item, box set and site setting. |
| `02-seo-routing/` | JSON-LD, robots, sitemaps, `llms.txt`, the 301 map, nginx + compose templates, and the registry loader both the site and the SEO generator use. |
| `03-site/` | The Astro app: pages, components, styles, content notes, card art, OG images, the parked API service. |
| `04-lessons/` | Lesson shipping tooling: `PLAYBOOK.md`, `PASSPORT.md`, house-style and preparation scripts. |
| `05-base-path/` | Checklist and verifier for moving an app under a base path. |
| `08-launch/` | Launch runbook and the cutover/ship scripts. |
| `docs/screenshots/` | The live-site screenshots used above. |
| `ITGUY-HANDOFF.md`, `UPDATE-2026-11-24.md` | Build handover notes. |

Not in this repo: `node_modules/`, `dist/`, `release/`, `02-seo-routing/out/` (all generated), the server's deployment scripts, and the lesson bodies themselves (they live on the lessons mount, one folder per lesson).

---

## Local development

```bash
cd 03-site
npm ci
npm run dev        # copies fonts, then astro dev
```

Node 20+ and npm are the only requirements. The Astro config allows Vite to read `../registry.json`, so the site and the SEO generator always see the same data.

---

## Conventions worth knowing

- **One number per shipped thing.** `no` is the rendered label ("No. 013"); items still building have no number.
- **Only live things count.** Homepage totals filter on `status === 'live'`.
- **Primary actions open in a new tab** — `target="_blank" rel="noopener noreferrer"` on every "Open it", "Play it", "Start the lesson", "Watch on YouTube".
- **`index: false` does not deindex the item page.** It keeps the item's own host out of the sitemap; `/make/<slug>/` stays crawlable.
- **Colour is one field, four surfaces.** Changing `colors[0]` repaints the spine, the box-set mini spines, the make-page strip and the generated card art together.

---

## Credits

Site, content and build: Agnishwar Banerjee ([agnishwarbanerjee.info](https://agnishwarbanerjee.info)) · [AyeBee Talks](https://www.youtube.com/@ayebeetalks) · [ayebee.me](https://ayebee.me)

Infrastructure and operations: self-hosted on a VPS — Docker, nginx, Traefik, Let's Encrypt.
