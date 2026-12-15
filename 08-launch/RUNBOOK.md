# ayebee.online launch runbook

Rewritten 22 Nov 2026. What changed since the 1 Nov version:
- **lessons.ayebee.online is already live** with four lessons served by a pre-kit nginx container. The kit now
  adopts them (`adopt-live-lessons.sh`) and takes the host over with no gap.
- **One shared lessons folder** (`/docker/ayebee-lessons/<folder>/`) served by the shelf's own container, instead of
  one container per lesson. Rent a GPU and ImaGen move into it too.
- The cybersecurity lesson moves from `/isaaca-cybersecurity-fundamentals/` to `/cybersecurity-fundamentals/` (301).
- The Lessons home replaces the 404 at `lessons.ayebee.online/`; `/index.html` 301s to `/`.
- New lessons ship with `ship-lesson.sh` (04-lessons/PLAYBOOK.md): AB approves on Telegram, then deploy plus an
  unpublished ayebee.me draft.

Everything runs on the VPS (ITGuy or Claude Code). Nothing here touches Nextcloud, OpenClaw, ayebee.me or
agnishwarbanerjee.info except where a step says so. Dates are proposals; each block is safe to stop after.

## Content gate

Done for the six original items (20 to 22 Nov). **Open for the four lessons already live**, not blocking launch:
why-lines (140 characters) and, if AB wants, "Why I built it" / "What I learned" for Transformers, Cybersecurity
Fundamentals, Thinking Fourth-Dimensionally, Imagination in Practice; the Inner work box blurb and the two widened
blurbs (Hands-on AI, Own your data) are drafts for him to confirm.

---

## Block 0: preflight (30 minutes)

1. **VPS snapshot** in the Hostinger panel (still on the backlog; do it now)
2. **Traefik facts** (02-seo-routing README, step 0):
   ```
   docker inspect traefik-d9zg-traefik-1 --format '{{.Config.Image}} {{json .Args}}'
   ```
   Note whether a file provider exists (`--providers.file.directory=` or `.filename=`). That directory is
   `TRAEFIK_DYNAMIC` below. No file provider: paste `03-site/release/traefik/...` redirects as labels instead
   (`02-seo-routing/out/traefik/redirect-labels.txt`), see that README.
3. **What answers today:**
   ```
   for h in ayebee.online www.ayebee.online lessons.ayebee.online tools.ayebee.online lab.ayebee.online; do
     printf '%-24s %s\n' $h "$(dig +short $h | head -1)"; done
   curl -sI https://ayebee.online/ | head -3; curl -s https://ayebee.online/robots.txt | head -5
   for n in $(docker ps --format '{{.Names}}'); do docker inspect $n --format '{{json .Config.Labels}}' \
     | grep -o 'Host([^)]*ayebee\.online[^)]*)' | sed "s/^/$n  /"; done
   ```
   Every host must resolve to `194.164.148.241`. **ayebee.online already serves a robots.txt that blocks
   crawlers**: find out what (a parking page, a placeholder container). If a container on this VPS claims
   `Host(ayebee.online)`, stop it before Block 2 or it will fight the shelf for the apex.
4. **DNS** for anything missing: A records `@`, `www`, `tools`, `lab` (lessons already exists) to
   `194.164.148.241`, plus the Google Search Console Domain-property TXT record
5. **ntfy topic** for the contact form (e.g. `ayebee-contact`) with an access token; AB subscribes on his phone
6. **Ghost integration** on ayebee.me: Settings > Integrations > Add custom integration "ayebee.online",
   copy the Admin API key (used for the waitlist and for lesson drafts)
7. Tools on the VPS: `node -v` (20+), `rsync`, `unzip`, `curl`, `sha256sum`

## Block 1: get the kit and adopt the live lessons (no visitor sees anything change)

```bash
cd ~ && unzip ayebee-online-kit-<date>.zip          # or copy the folder; keep it at ~/ayebee-online-kit
cd ~/ayebee-online-kit/03-site && npm ci
npm i --no-save playwright && npx playwright install --with-deps chromium     # screenshots and share cards
cd ~/ayebee-online-kit
sudo ./08-launch/adopt-live-lessons.sh
```

It finds the container serving lessons.ayebee.online, snapshots its files to
`/docker/ayebee-lessons-backup/pre-kit-lessons-<time>/`, checks each lesson against the hashes AB recorded
(45ba0653, 484bff56, 14194104, 34e33dd0), then installs all four in `/docker/ayebee-lessons/`:
- house style (cybersecurity: "AyeBee Learning" / "Learning Lab" become AyeBee Lessons, the "supplied by the learner"
  wording goes, the standard footer is added)
- the AyeBee bar (same-origin), canonical, robots, title and JSON-LD; a passport (`ayebee.json`) from the registry
- cybersecurity moves to `/cybersecurity-fundamentals/`; its progress key in the browser is untouched
- registry: launch dates and "Shipped as No. 007 to 010." in the ship log; the cybersecurity 301 switched on

If it stops on a hash: a lesson changed since AB recorded it. Ask him, then `--accept-hash-mismatch`.
Then fill what you can in each `/docker/ayebee-lessons/<folder>/ayebee.json` from the lesson itself
(cybersecurity: `facts.stages`, `facts.time`, `facts.timeLabel`, `facts.level`, `covers`).

## Block 2: deploy the shelf (this is the switch)

```bash
cd ~/ayebee-online-kit/03-site && npm run og && npm run build
```
The build log shows `episodes: N from "<channel title>"`: **check the channel title is AyeBee Talks**.
```bash
sudo mkdir -p /docker/static-ayebeeonline
sudo rsync -a --delete --exclude api/.env release/ /docker/static-ayebeeonline/
cd /docker/static-ayebeeonline
sudo cp api/.env.example api/.env && sudo nano api/.env       # NTFY_URL, NTFY_TOKEN, GHOST_URL, GHOST_ADMIN_KEY
sudo docker compose up -d
export TRAEFIK_DYNAMIC=<dir from Block 0>
sudo cp ~/ayebee-online-kit/03-site/release/traefik/ayebee-online-redirects.yml "$TRAEFIK_DYNAMIC/"
```
The moment the container starts, its lessons router (priority 50) outranks the old container's (default ~29), so
lessons.ayebee.online is served from `/docker/ayebee-lessons/` with the Lessons home at `/`.

```bash
sudo ~/ayebee-online-kit/08-launch/adopt-live-lessons.sh --check
curl -sI https://ayebee.online/ | head -1                       # 200
curl -sI https://www.ayebee.online/ | grep -i location          # -> https://ayebee.online/
curl -sI https://tools.ayebee.online/ | grep -i location        # -> https://ayebee.online/tools/
curl -sI https://lab.ayebee.online/ | grep -i location          # -> https://ayebee.online/lab/
curl -s  https://ayebee.online/api/health                        # ok
curl -sI https://lessons.ayebee.online/bar.js | grep -i content-type   # application/javascript
```
**Rollback** (lessons only): in `/docker/static-ayebeeonline/docker-compose.yml` set `abo-lessons.priority=1`,
`docker compose up -d`: the old container wins again. Whole shelf: `docker compose down` there.
Leave the old lessons container running for 7 days as the rollback, then `docker compose down` in its folder
(the check prints where).

## Block 3: move Rent a GPU and ImaGen into the shared folder

```bash
cd ~/ayebee-online-kit
sudo ./08-launch/move-lesson.sh rentagpu    # rentagpu.ayebee.xyz -> lessons.ayebee.online/rentagpu/
sudo ./08-launch/move-lesson.sh imagen      # lessons.ayebee.xyz/image-generation/ -> /self-hosted-image-generation/
```
Each copies the old container's files into `/docker/ayebee-lessons/<folder>/`, rewrites paths, adds bar, head
markup and passport, and runs `verify.sh`. Fix anything under CHECK BY HAND, click through once, then:
```bash
sudo -E ./08-launch/cutover.sh rentagpu
sudo -E ./08-launch/cutover.sh imagen       # also switches on the lessons.ayebee.xyz catch-all
```

## Block 4: fill the cards, open the log, test by hand

```bash
cd ~/ayebee-online-kit/03-site
for u in rentagpu self-hosted-image-generation ai-transformers-explained cybersecurity-fundamentals \
         neville-goddard-summary neville-goddard-imagination-in-practice; do
  node scripts/ingest.mjs https://lessons.ayebee.online/$u/ --write; done      # facts + screenshots
node ../08-launch/kit.mjs open
npm run og && npm run build && sudo rsync -a --delete --exclude api/.env release/ /docker/static-ayebeeonline/
```
- Send a contact message from the site (AB's phone buzzes); join one waitlist (member appears in Ghost with label
  `waitlist-personal-privacy`, no newsletter)
- On a phone: tap a box set, tap a spine, swipe the sheet down, open a slug page, use Share
- Optional, AB's call: unpublished ayebee.me drafts for the four adopted lessons:
  `for s in ai-transformers-explained cybersecurity-fundamentals neville-goddard-summary neville-goddard-imagination-in-practice; do node ../04-lessons/ghost-draft.mjs $s; done`

## Block 5: tell search engines

1. Search Console: verify the Domain property; submit `https://ayebee.online/sitemap-index.xml` and
   `https://lessons.ayebee.online/sitemap.xml`
2. Bing Webmaster Tools: import from Search Console
3. IndexNow: generate a key, put `<key>.txt` in `03-site/public/`, rebuild, ping once with the apex URLs
4. Validate with the Rich Results Test and the schema.org validator: `/`, `/make/imagen/`, `/box/inner-work/`,
   `/talks/`, `https://lessons.ayebee.online/neville-goddard-summary/`
5. LinkedIn featured link, the agnishwarbanerjee.info footer line, X bio
6. Other domains' robots.txt (`02-seo-routing/out/other-domains/`): copy each to the location in its header

## Weeks after: the four apps, then new lessons

| App | Notes |
|---|---|
| See1Day, BLR Now | confirm stacks; `05-base-path/CHECKLIST.md`, then `sudo -E ./08-launch/cutover.sh <slug>` |
| SeeMyMoney, ASS Screener | Next.js `basePath` + cookie path for SeeMyMoney |

A week of clean logs after each cutover, remove the app's old `Host(*.ayebee.xyz)` labels; keep the redirect a year.

**New lessons:** `04-lessons/PLAYBOOK.md` (`ship-lesson.sh`, AB approves on Telegram, deploy, ayebee.me draft).

Weekly cron (Talks shelf picks up new episodes; drift report on lessons):
```
0 6 * * 1 cd ~/ayebee-online-kit/03-site && node scripts/ingest.mjs --check-all > /tmp/ayebee-drift.txt; npm run build && rsync -a --delete --exclude api/.env release/ /docker/static-ayebeeonline/
```

## Later

- `legacyApex.enabled` for ayebee.xyz once its content has folded into agnishwarbanerjee.info
- Covers for box pages; per-episode transcripts for Talks
- The object palette in `config.json` is now fully used (10 colours, 10 numbered things): from No. 011 on, colours
  repeat. Fine inside different boxes; add colours to the palette if AB wants every book distinct
