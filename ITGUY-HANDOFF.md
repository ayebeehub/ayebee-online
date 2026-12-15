# ITGuy handoff: ayebee.online launch + lesson pipeline

From AB, 22 Nov 2026. Read this page, then work through `08-launch/RUNBOOK.md` block by block.
**Already launched? Apply `UPDATE-2026-11-24.md` (logo, terms, ship log, live counts, card pictures, Talks fix).**

## What you are deploying

| Host | What | Served by |
|---|---|---|
| `ayebee.online` (+ `www` 301) | The shelf: everything AB makes, in box sets, with a slug page per thing at `/make/<slug>/` | `static-ayebeeonline` (nginx) |
| `ayebee.online/api/` | Contact form (to ntfy) and waitlist (to Ghost members) | `ayebeeonline-api` (node) |
| `lessons.ayebee.online` | Lessons home at `/`; every lesson a folder of `/docker/ayebee-lessons/` | `static-ayebeeonline` |
| `tools.` / `lab.ayebee.online` | Root 301s to the shelf pages; apps claim their own paths as they move | `static-ayebeeonline` + each app |

One compose stack at `/docker/static-ayebeeonline/` (two containers). Traefik is `network_mode: host`: no networks
block, routing by labels, certresolver `letsencrypt`, entrypoint `websecure`, log limits on every service.

## Already live, and how the kit takes it over

lessons.ayebee.online is served today by an older nginx container with four lessons. The kit adopts them:

| Live today | After | Registry | Box |
|---|---|---|---|
| `/ai-transformers-explained/` | same URL | No. 007 Transformers, Explained | Hands-on AI |
| `/isaaca-cybersecurity-fundamentals/` | `/cybersecurity-fundamentals/` (old URL 301s, path and query kept) | No. 008 Cybersecurity Fundamentals | Own your data |
| `/neville-goddard-summary/` | same URL | No. 009 Thinking Fourth-Dimensionally | Inner work (new) |
| `/neville-goddard-imagination-in-practice/` | same URL | No. 010 Imagination in Practice | Inner work (new) |
| `/` 404, `/index.html` meta-refresh | `/` = Lessons home, `/index.html` 301 to `/`, branded 404 for bad paths | | |

`adopt-live-lessons.sh` snapshots and hash-checks the live files, applies house style, installs them in the shared
folder; nothing changes for visitors until the shelf container starts (Block 2), whose lessons router has priority 50
against the old container's default (~29). Keep the old container 7 days as the rollback, then remove it.

## Order of work

1. **Block 0** preflight: snapshot, Traefik file provider, DNS, find out what serves ayebee.online today
   (its robots.txt currently blocks crawlers), ntfy token, Ghost Admin key
2. **Block 1** `adopt-live-lessons.sh`
3. **Block 2** build + deploy the shelf, then `adopt-live-lessons.sh --check` (must print PASS)
4. **Block 3** `move-lesson.sh rentagpu`, `move-lesson.sh imagen`, then `cutover.sh` each
5. **Block 4** ingest the existing lessons (screenshots, facts), open the log, hand tests
6. **Block 5** Search Console, Bing, IndexNow, validators
7. Later: See1Day, BLR Now, SeeMyMoney, ASS Screener per `05-base-path/CHECKLIST.md`

## Every new lesson from now on

`04-lessons/PLAYBOOK.md`. In short:
```bash
sudo ./08-launch/ship-lesson.sh <slug> <lesson.html|folder|zip> --box <box>   # stage, nothing public
#   write "What it is" if asked (ITGUY TODO), then --packet
#   send .ship/<slug>/TELEGRAM.txt + 6 screenshots to AB on Telegram, wait
sudo ./08-launch/ship-lesson.sh <slug> --approve [--why "..."]               # deploy + unpublished ayebee.me draft
sudo ./08-launch/ship-lesson.sh <slug> --reject                              # or undo
```
The slug becomes the folder (`lessons.ayebee.online/<slug>/`) and the notes page (`ayebee.online/make/<slug>/`).
Box sets: `hands-on-ai`, `personal-finance`, `investing`, `own-your-data`, `inner-work`.

## Rules

- **Nothing goes public without AB's "approved".** Staging is served only on 127.0.0.1.
- **Never publish or email from Ghost.** The script creates drafts only; AB publishes.
- **Never write AB's voice fields**: `why`, "Why I built it", "What I learned". You may write "What it is" and
  "For" from the lesson's own content, following the PLAYBOOK's copy rules.
- Don't edit files under `/docker/ayebee-lessons/` by hand without a backup in `/docker/ayebee-lessons-backup/`.
- Don't touch Nextcloud, OpenClaw, ayebee.me's Ghost container or agnishwarbanerjee.info.
- `rsync --delete` only ever targets `/docker/static-ayebeeonline/` (lessons live outside it on purpose).

## Done means

- `adopt-live-lessons.sh --check` prints PASS
- `https://ayebee.online/` 200; www/tools/lab roots 301 as in Block 2; `/api/health` ok
- `https://lessons.ayebee.online/isaaca-cybersecurity-fundamentals/x/?probe=1` 301s to `/cybersecurity-fundamentals/x/?probe=1`
- Rent a GPU and ImaGen answer on lessons.ayebee.online, their old addresses 301
- A test contact message reached AB's phone; a test waitlist signup appears in Ghost with its label
- Report back to AB: the `--check` output, anything under CHECK BY HAND, and what was serving ayebee.online before

## If something breaks

- Lessons wrong after Block 2: set `abo-lessons.priority=1` in `/docker/static-ayebeeonline/docker-compose.yml`,
  `docker compose up -d` (old container serves again). Snapshot of the old files: `/docker/ayebee-lessons-backup/pre-kit-lessons-*`
- A cutover wrong: set its `cutover` back to false in `02-seo-routing/config.json`, rebuild, recopy the redirects YAML
- Whole shelf: `docker compose down` in `/docker/static-ayebeeonline` (nothing else depends on it)
