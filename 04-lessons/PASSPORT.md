# The AyeBee passport: `ayebee.json`

Every lesson (and later every tool or experiment) publishes one small file at the root of its own folder:

```
https://lessons.ayebee.online/personal-privacy/ayebee.json
```

It is the lesson describing itself to ayebee.online. `03-site/scripts/ingest.mjs` reads it to create the book on
the shelf and fill the lesson's slug page. Without it, ingest can still put the book on the shelf from the page's
own meta tags and JSON-LD, but the card will be thin and the report will ask for a passport.

**You rarely write one by hand:** `08-launch/ship-lesson.sh` drafts it from the page (`04-lessons/draft-passport.mjs`).
**Where to start otherwise:** `02-seo-routing/out/passports/<slug>.ayebee.json` is a pre-filled stub for every planned
thing (name, slug, box, URL and one-liner already in). Copy it into the lesson's build output, fill the nulls,
ship it with the lesson. Schema: `https://ayebee.online/schema/ayebee-passport.v1.json`.

## Fields

| Field | Required | Goes to | Notes |
|---|---|---|---|
| `version` | yes | | always `1` |
| `slug` | yes | URL of the slug page, `/make/<slug>/` | lowercase-hyphenated; must match the lesson's folder |
| `name` | yes | spine, card, every label | 40 characters max |
| `spineName` | if `name` > 20 chars | book spine only | about 18 characters; the full name shows everywhere else |
| `type` | yes | which shelf, which object | `lesson`, `tool` or `experiment` |
| `oneLiner` | yes | card, meta description, llms.txt | 90 characters max; leads with what it does |
| `box` | lessons | box set membership | `hands-on-ai`, `personal-finance`, `investing`, `own-your-data`, `inner-work`; `null` sits loose |
| `url` | | "Open it" button | defaults to wherever the passport was found |
| `summary` | recommended | slug page "What it is" | two or three plain sentences |
| `for` | recommended | "For:" line | one sentence |
| `why` | recommended | card "Why I built it" | 140 characters max, AB's voice |
| `whyLong` | | slug page "Why I built it" | a short paragraph |
| `learned` | | "What I learned building it" | 3 to 5 bullets |
| `covers` | recommended | "What it covers" | stage or module titles, in order |
| `facts.stages` | lessons | "Stages" tile | integer |
| `facts.time` | lessons | Course markup (and the tile if no label) | ISO 8601: `PT45M`, `PT1H30M` |
| `facts.timeLabel` | | "Time" tile | what a person reads: `45 to 70 min` |
| `facts.level` | lessons | "Level" tile | e.g. Beginner |
| `facts.costsYou` | lessons | "Costs you" tile | e.g. Nothing, or "A few hours of GPU rental" |
| `facts.does` / `realOrDemo` / `needsAccount` / `price` | tools | tool tiles | |
| `stack` | | "Built with" chips | public names only |
| `colors` | | spine colour | `[main, ink]` from the palette in `config.json`; omit and ingest picks an unused one |
| `launched` / `updated` | recommended | dates, sitemap `lastmod`, log | ISO dates; bump `updated` whenever the lesson changes |
| `pages` | | lessons sitemap | inner pages relative to the lesson, e.g. `stage-1/` |
| `screenshot` | | card and slug page | relative path to a 16:10 PNG; omit and ingest takes one at 1440x900 |
| `related` | | "Related on the shelf" | slugs |

Copy rules (the ingest refuses to write if broken): no em dashes; one-liner 90 and why 140 characters max.
Banned words get a warning: transform, unlock, leverage, seamless, cutting-edge, journey.

## Example

```json
{
  "version": 1,
  "slug": "personal-privacy",
  "name": "Personal Privacy",
  "type": "lesson",
  "box": "own-your-data",
  "url": "https://lessons.ayebee.online/personal-privacy/",
  "oneLiner": "Your data, your phone, your accounts. India-first.",
  "summary": "Personal Privacy is an interactive lesson on keeping your personal data yours, written for how people in India actually live online.",
  "for": "Anyone in India with a smartphone, a dozen apps and a vague unease about where their data goes.",
  "why": "Because every privacy guide I found assumed you lived in California.",
  "learned": ["Most privacy wins come from three settings, not thirty"],
  "covers": ["What your phone knows", "Aadhaar and your identity", "Accounts and passwords", "Personal security"],
  "facts": { "stages": 4, "time": "PT1H", "level": "Beginner", "costsYou": "Nothing" },
  "stack": ["Interactive HTML", "Self-hosted"],
  "launched": "2026-11-20",
  "updated": "2026-11-20",
  "pages": ["stage-1/", "stage-2/", "stage-3/", "stage-4/"]
}
```

## Also in every lesson's own page

- The AyeBee bar before `</body>`: `<script src="https://lessons.ayebee.online/bar.js" data-slug="<slug>" defer></script>`
  (lessons load it from their own host, so they make no cross-site request; tools and experiments use `https://ayebee.online/bar.js`)
- The standard footer (`04-lessons/snippets/lesson-footer.html`) if the lesson has none; `house-style.mjs` adds it
- After ingest, its head markup: `02-seo-routing/out/jsonld/product/<slug>.json` (paste the graph into a
  `<script type="application/ld+json">`, and the title and robots from `_meta`)
- Relative asset paths, since it is served under `/<slug>/` (`05-base-path/CHECKLIST.md`)
