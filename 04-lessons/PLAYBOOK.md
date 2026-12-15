# Shipping a lesson: playbook for ITGuy

Updated 22 Nov 2026. Replaces the per-lesson-container version.

Give ITGuy one line: **"Ship lesson `<slug>` from `<file>` per 04-lessons/PLAYBOOK.md."**
Everything runs on the VPS in `~/ayebee-online-kit`. One lesson at a time.

## How lessons are hosted now

Every lesson is a plain folder: `/docker/ayebee-lessons/<slug>/index.html`. The `static-ayebeeonline` container
mounts that directory read-only and serves it at `https://lessons.ayebee.online/<slug>/`. There is no per-lesson
container, compose file or Traefik label. Adding a lesson is adding a folder; the scripts below do it for you.

| Path on the VPS | What it is |
|---|---|
| `/docker/ayebee-lessons/<slug>/` | live lessons (public) |
| `/docker/ayebee-lessons-staging/<slug>/` | a lesson waiting for AB's approval (never public) |
| `/docker/ayebee-lessons-backup/` | untouched originals and previous versions (never public) |
| `~/ayebee-online-kit/.ship/<slug>/` | the approval packet for AB: `TELEGRAM.txt`, `APPROVAL.md`, `shots/*.png` |

## What happens automatically

From the lesson file alone, `08-launch/ship-lesson.sh` produces: the folder and slug, the passport
(`ayebee.json`), the registry record and its number, the book on the homepage shelf inside its box set, the slug page
`ayebee.online/make/<slug>/`, the row on the Lessons home, sitemaps, `llms.txt`, the AyeBee bar, canonical and
JSON-LD inside the lesson, the share card, a screenshot, the ship-log entry, and after approval an **unpublished**
draft post on ayebee.me.

## 1. Stage (nothing public)

```bash
cd ~/ayebee-online-kit
sudo ./08-launch/ship-lesson.sh <slug> <file.html | folder | file.zip> --box <box>
```

- **Slug:** lowercase-hyphenated, short, says the topic (`personal-privacy`, not `pp-v2-final`). For a planned
  lesson (Personal Privacy, Personal Finance, Investing Basics, Personal Cloud, Basic Agentic, Budgetio) use its
  registry slug so it keeps its waitlist and notes.
- **Box:** `hands-on-ai`, `personal-finance`, `investing`, `own-your-data`, `inner-work`. Not sure? Ask AB. A new
  box needs a record in `registry.json` (slug, name, order, colour, labelInk, blurb) and a `box-<slug>` glyph in
  `03-site/src/lib/glyphs.mjs` first.

The script: unpacks the lesson, applies house style (brand names, standard footer if missing), drafts the passport
from the page, serves it on a private port, ingests it, adds bar/canonical/JSON-LD, builds the site and takes six
screenshots.

If ingest stops: usually no one-liner (the page's meta description is missing or over 90 characters) or an em dash.
Fix `/docker/ayebee-lessons-staging/<slug>/ayebee.json` and run the same command again.

## 2. ITGuy's own checks (before AB sees anything)

1. **"What it is"**: if the script prints `ITGUY TODO`, write two or three plain sentences in
   `03-site/content/<slug>.md` under `## What it is`. Follow `ab-writing-dna` at the tight register: what it does
   first, one parenthetical at most, no em dashes, no exclamation marks, none of the banned words (transform, unlock,
   leverage, seamless, cutting-edge, journey), no claims the lesson does not make.
2. **`## For`**: one sentence, from the lesson's own audience line.
3. **Passport nulls**: fill `facts` (stages, time, timeLabel, level, costsYou) and `covers` from the lesson.
4. **Spine**: a name over 20 characters overflows the book spine. Add `"spineName"` (about 18 characters) to the
   registry record. The full name still shows everywhere else.
5. **Card picture.** Every shelf card shows a picture by default: the build draws a generic one from the type, glyph and
   colours (`03-site/scripts/make-card-art.mjs`). Before AB sees it, add a bespoke scene for the new slug to
   `03-site/src/lib/card-art.mjs` (640 x 400, flat shapes in the thing's colour, its tints, paper, wall and ink;
   a chart, a visual metaphor or an object; no words), or set `art.card` in the registry to a photo or chart.
   `node scripts/make-card-art.mjs` reports which things still use the generic picture.
6. **CHECK BY HAND** lines from prepare-lesson (paths built inside JavaScript): open the staged copy, fix.
7. Then: `sudo ./08-launch/ship-lesson.sh <slug> --packet` (rebuilds the screenshots and the packet).

Never write `why`, `Why I built it` or `What I learned`. Those are AB's.

## 3. Ask AB (stop here)

Send `.ship/<slug>/TELEGRAM.txt` and the six PNGs in `.ship/<slug>/shots/` on Telegram. Wait.

| AB says | Run |
|---|---|
| "approved" | `sudo ./08-launch/ship-lesson.sh <slug> --approve` |
| "approved, why: ..." | `sudo ./08-launch/ship-lesson.sh <slug> --approve --why "..."` (140 characters max) |
| edits | apply them to `03-site/content/<slug>.md` or `registry.json`, then `--packet` again (or straight `--approve` if trivial) |
| "no" | `sudo ./08-launch/ship-lesson.sh <slug> --reject` (restores everything; nothing was ever public) |

## 4. Approve = deploy

`--approve` rebuilds, moves the folder live, rsyncs the shelf, runs `verify.sh`, and creates the ayebee.me draft
(never published, never emailed). Set `TRAEFIK_DYNAMIC` in the environment if the redirects file changed.
Then by hand:
- Search Console: resubmit `https://lessons.ayebee.online/sitemap.xml` and `https://ayebee.online/sitemap-index.xml`
- IndexNow: ping the lesson URL and its `/make/<slug>/` page
- Tell AB it is live, with the draft link the script printed. Members labelled `waitlist-<slug>` in Ghost are
  waiting for his launch email.

## Updating a live lesson

```bash
sudo cp -a /docker/ayebee-lessons/<slug> /docker/ayebee-lessons-backup/<slug>-$(date +%Y%m%d%H%M%S).prev
# copy the new files into a scratch folder, then:
node 04-lessons/house-style.mjs <scratch> --write
node 04-lessons/prepare-lesson.mjs <slug> <scratch> --old-base /<slug>/ --backup /docker/ayebee-lessons-backup/<slug>-new.orig --write
cp ayebee.json from the live folder into <scratch> if the new build has none; bump its "updated" date
sudo rsync -a --delete <scratch>/ /docker/ayebee-lessons/<slug>/
cd 03-site && node scripts/ingest.mjs https://lessons.ayebee.online/<slug>/ --write --refresh --no-shot
npm run build && sudo rsync -a --delete --exclude api/.env release/ /docker/static-ayebeeonline/
```

## Renaming a lesson's folder

Add the old URL to the record's `legacyUrls`, change `url`, set `cutover.<slug>: true` in
`02-seo-routing/config.json`, move the folder, rebuild and deploy (copy the redirects YAML to Traefik's dynamic
directory too). Both nginx and Traefik then 301 the old path, keeping path and query.

## Weekly drift check (cron-safe)

```bash
cd ~/ayebee-online-kit/03-site && node scripts/ingest.mjs --check-all     # report only
```
