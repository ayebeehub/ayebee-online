# 03-site: the ayebee.online build

Astro 5 static site. Everything comes from `../registry.json` (the things, boxes, colours, URLs) plus
`../02-seo-routing/config.json` (cutovers, routing). Prose lives in `content/<slug>.md`, the ship log in
`data/log.json`. Nobody hand-edits a page to add a thing.

```
npm ci                 # once (Node 20+)
npm run build          # fetch YouTube feed -> SEO kit -> astro build -> release/
npm run build:offline  # same, without the YouTube fetch
npm run dev            # local preview at localhost:4321
npm run og             # re-render share cards + icons (needs Playwright; PNGs are committed)
```

`release/` is laid out exactly like `/docker/static-ayebeeonline/` on the VPS. See `../08-launch/RUNBOOK.md`.

## What gets built

| URL | Source |
|---|---|
| `/` | `src/pages/index.astro`: hero, four shelves (cap 8 + bookend), side card / mobile bottom sheet, contact |
| `/make/<slug>/` | `src/pages/make/[slug].astro`: one per thing; live, being-built and retired variants |
| `/box/<slug>/` | box set pages |
| `/tools/`, `/lab/` | full shelves, the crawlable lists |
| `/talks/`, `/talks/<episode>/` | from `data/episodes.json` (refreshed from the channel feed on every `npm run build`) |
| `/log/`, `/about/`, `/contact/`, `/404.html` | |
| `/bar.js` | the shared AyeBee bar, generated from the registry |
| lessons.ayebee.online `/` | `src/pages/lessons-home/`, moved to its own host folder by `scripts/assemble.mjs` |
| `/robots.txt`, sitemaps, `/llms.txt` | written by `../02-seo-routing/build.mjs`, copied in by assemble |
| `/api/contact`, `/api/waitlist` | `api/server.mjs`, its own tiny container (no dependencies) |

## Adding a lesson (or tool, or experiment)

For lessons use `../08-launch/ship-lesson.sh` (procedure: `../04-lessons/PLAYBOOK.md`); it runs ingest for you.
Ingest by hand:

```
npm run ingest -- https://lessons.ayebee.online/<slug>/            # dry run
npm run ingest -- https://lessons.ayebee.online/<slug>/ --write    # then review, npm run og && npm run build
npm run ingest -- --check-all                                     # weekly drift check
```
Reads the lesson's passport (`<url>/ayebee.json`, spec in `../04-lessons/PASSPORT.md`), then its JSON-LD and meta,
and writes the registry record, `content/<slug>.md`, a screenshot and a log entry. Full procedure for an agent:
`../04-lessons/PLAYBOOK.md`.

## Everyday edits

- **Add a thing:** add a record to `registry.json`, write `content/<slug>.md`, run `npm run og`, then `npm run build`.
- **Ship a thing:** set `status: "live"`, `url`, `colors`, `launched` in the registry; add a log entry; rebuild.
- **Why-line / dates / screenshots:** registry fields `why`, `launched`, `updated`, `art.shot` (put images in
  `public/shots/` and set `"shot": "shots/<slug>.png"`). The slug page shows its screenshot frame only once `art.shot` is set.
- **Log entry:** add `{ "date": "2026-11-02", "slug": "imagen", "text": "Moved to lessons.ayebee.online." }` to `data/log.json`.
- **Notes sections** (`content/<slug>.md`, all optional): `## What it is` (or `## What it will be`), `## For`,
  `## Why I built it`, `## What I learned building it` (bullets), `## What it will cover`, `## Caption`, `## Closer`.
  Empty sections are simply not shown, so nothing ships as a placeholder.
- **New logo:** replace the two paths in `src/lib/mark.mjs`, then `npm run og`.

## The AyeBee bar on each product

Before `</body>` of every product page:
```html
<script src="https://ayebee.online/bar.js" data-slug="imagen" defer></script>
```
It inserts a 40px strip at the top: AyeBee Online, "No. 002 · About this ↗" to the slug page, and a
"More from the shelf" menu. Shadow DOM, so it cannot touch the app's CSS. `data-position="bottom"` pins it to
the bottom for apps with their own fixed header. Styles travel inside the script (one request, not two).

## Contact + waitlist API

`api/server.mjs`, run by the stock `node:22-alpine` image (see `docker-compose.yml`). Config in `api/.env`:
- Contact goes to ntfy (`NTFY_URL`, optional `NTFY_TOKEN`). `NTFY_EMAIL` makes ntfy also email you, which needs
  SMTP set on the ntfy server (`smtp-sender-*` in its server.yml).
- Waitlist creates a Ghost member on ayebee.me with label `waitlist-<slug>` and **no newsletters**
  (`GHOST_ADMIN_KEY` from Ghost admin > Integrations > custom integration). Your launch job filters members by that label.
- Spam: honeypot field + time-to-submit check + 5 posts per IP per 10 minutes. Bots get a silent "ok".
