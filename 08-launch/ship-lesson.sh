#!/usr/bin/env bash
# Ships a new lesson onto lessons.ayebee.online and the ayebee.online shelf, with AB's approval in the middle.
#
#   sudo ./ship-lesson.sh <slug> <source> [--box <box>]     # 1. STAGE: nothing public. Builds everything, writes the
#                                                            #    approval packet (.ship/<slug>/) for AB on Telegram
#   sudo ./ship-lesson.sh <slug> --approve [--why "..."]    # 2. after AB says "approved": deploy + ayebee.me draft
#   sudo ./ship-lesson.sh <slug> --reject                   #    or undo the staging completely
#
# <source> is the lesson as AB handed it over: a folder with index.html, a single .html file, or a .zip of either.
# <slug> becomes the folder (lessons.ayebee.online/<slug>/) and the slug page (ayebee.online/make/<slug>/); for a
# planned lesson use its registry slug. One lesson at a time (a lock file enforces it).
set -euo pipefail
SLUG="${1:?usage: ship-lesson.sh <slug> <source>|--approve|--reject}"; shift
KIT="$(cd "$(dirname "$0")/.." && pwd)"
SITE="$KIT/03-site"; STATIC=/docker/static-ayebeeonline
cfg() { node -e "const c=require('$KIT/02-seo-routing/config.json');console.log((c.lessonHosting||{})['$1']||'$2')"; }
LDIR=$(cfg dir /docker/ayebee-lessons); BDIR=$(cfg backupDir /docker/ayebee-lessons-backup)
SDIR=$(cfg stagingDir /docker/ayebee-lessons-staging); PORT=$(cfg previewPort 8099)
SHIP="$KIT/.ship/$SLUG"; LOCK="$KIT/.ship/LOCK"
say() { printf '\n== %s\n' "$*"; }
for c in node npm curl rsync docker unzip; do command -v $c >/dev/null || { echo "missing on this machine: $c"; exit 1; }; done
node -e "require('$SITE/node_modules/playwright')" 2>/dev/null || { echo "Playwright missing: cd $SITE && npm i --no-save playwright && npx playwright install --with-deps chromium"; exit 1; }
[[ "$SLUG" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || { echo "slug must be lowercase-hyphenated (got $SLUG)"; exit 1; }
mkdir -p "$KIT/.ship" "$LDIR" "$BDIR" "$SDIR"

restore() {
  local B="$SHIP/backup"
  cp "$B/registry.json" "$KIT/registry.json"; cp "$B/log.json" "$SITE/data/log.json"
  if [ -f "$B/notes.md" ]; then cp "$B/notes.md" "$SITE/content/$SLUG.md"; else rm -f "$SITE/content/$SLUG.md"; fi
  rm -f "$SITE/public/shots/$SLUG.png"
}

packet() {
  say "Building the site and the approval screenshots"
  ( cd "$SITE" && npm run og >/dev/null && npm run build >/dev/null )
  node "$KIT/04-lessons/preview-shots.mjs" "$SLUG" "$SHIP/shots" >/dev/null && echo "screenshots in $SHIP/shots"
  say "Approval packet"
  if ! grep -q '^## What it is' "$SITE/content/$SLUG.md" 2>/dev/null; then
    cat <<EOT

ITGUY TODO before AB sees it: $SITE/content/$SLUG.md has no "## What it is". Write two or three plain sentences
from the lesson (PLAYBOOK.md step 4: what it does first, no em dashes, nothing the lesson does not say), then:
  sudo $0 $SLUG --packet
EOT
    return 1
  fi
  node "$KIT/04-lessons/approval-packet.mjs" "$SLUG" "$SHIP"
  cat <<EOT

Staged. Nothing is public. Send AB $SHIP/TELEGRAM.txt with the six PNGs in $SHIP/shots/.
When he answers:
  "approved"                      sudo $0 $SLUG --approve
  "approved, why: <text>"         sudo $0 $SLUG --approve --why "<text>"
  edits to the notes or registry  apply them in $SITE/content/$SLUG.md or registry.json, then --packet again or --approve
  "no"                            sudo $0 $SLUG --reject
EOT
}

case "${1:-}" in
--packet)
  [ -d "$SDIR/$SLUG" ] && [ -d "$SHIP/backup" ] || { echo "nothing staged for $SLUG"; exit 1; }
  packet; exit $? ;;
--reject)
  [ -d "$SHIP/backup" ] || { echo "nothing staged for $SLUG"; exit 1; }
  restore; rm -rf "$SDIR/$SLUG"; mv "$SHIP" "$KIT/.ship/$SLUG-rejected-$(date +%Y%m%d%H%M%S)"; rm -f "$LOCK"
  ( cd "$SITE" && npm run build >/dev/null ) && echo "Rejected: registry, notes and log restored; staging removed. Nothing was ever public."
  exit 0 ;;
--approve)
  [ -d "$SDIR/$SLUG" ] && [ -d "$SHIP/backup" ] || { echo "nothing staged for $SLUG: run ship-lesson.sh $SLUG <source> first"; exit 1; }
  shift
  if [ "${1:-}" = "--why" ]; then
    WHY="${2:?--why needs the text}"
    node -e "
      const fs=require('fs'),p='$KIT/registry.json',r=JSON.parse(fs.readFileSync(p,'utf8')),w=process.argv[1];
      if(w.length>140)throw new Error('why is '+w.length+' chars (max 140)'); if(w.includes('—'))throw new Error('no em dashes');
      r.items.find(i=>i.slug==='$SLUG').why=w; fs.writeFileSync(p,JSON.stringify(r,null,2)+'\n'); console.log('why set');" "$WHY"
  fi
  say "1. Rebuilding with AB's edits"
  ( cd "$SITE" && npm run og >/dev/null && npm run build )
  say "2. Putting the lesson live at https://lessons.ayebee.online/$SLUG/"
  STAMP=$(date +%Y%m%d%H%M%S)
  [ -d "$LDIR/$SLUG" ] && mv "$LDIR/$SLUG" "$BDIR/$SLUG-$STAMP.prev"
  mv "$SDIR/$SLUG" "$LDIR/$SLUG"; chmod -R a+rX "$LDIR/$SLUG"
  say "3. Deploying the shelf"
  rsync -a --delete --exclude api/.env "$SITE/release/" "$STATIC/"
  [ -n "${TRAEFIK_DYNAMIC:-}" ] && cp "$SITE/release/traefik/ayebee-online-redirects.yml" "$TRAEFIK_DYNAMIC/"
  sleep 2
  say "4. Checking"
  "$KIT/05-base-path/verify.sh" "https://lessons.ayebee.online/$SLUG/" || echo "  (verify flagged something: fix it in $LDIR/$SLUG, the shelf is already correct)"
  curl -s "https://ayebee.online/make/$SLUG/" | grep -q "lessons.ayebee.online/$SLUG/" && echo "  ok    ayebee.online/make/$SLUG/ is up and links to the lesson"
  curl -s "https://lessons.ayebee.online/" | grep -q "/$SLUG/" && echo "  ok    the Lessons home lists it"
  say "5. Draft post on ayebee.me (unpublished)"
  node "$KIT/04-lessons/ghost-draft.mjs" "$SLUG" || echo "  draft not created (see above); run later: node 04-lessons/ghost-draft.mjs $SLUG"
  rm -rf "$SHIP/backup"; rm -f "$LOCK"
  cat <<EOT

Shipped. Remaining by hand:
  - Search Console: resubmit https://lessons.ayebee.online/sitemap.xml and https://ayebee.online/sitemap-index.xml
  - IndexNow: ping https://lessons.ayebee.online/$SLUG/ and https://ayebee.online/make/$SLUG/
  - Tell AB: live, plus the ayebee.me draft link above. Members labelled waitlist-$SLUG are his launch email to send.
  - Commit the kit (registry.json, 03-site/content/$SLUG.md, 03-site/data/log.json, public/og, public/shots)
EOT
  exit 0 ;;
esac

# ------------------------------------------------------------------ stage
SRC="${1:?usage: ship-lesson.sh <slug> <source> [--box <box>]}"; shift
BOX=""; [ "${1:-}" = "--box" ] && BOX="${2:?--box needs a box slug}"
[ -e "$LOCK" ] && [ "$(cat "$LOCK")" != "$SLUG" ] && { echo "$(cat "$LOCK") is staged and waiting for AB. Approve or reject it first."; exit 1; }
[ -d "$LDIR/$SLUG" ] && { echo "lessons.ayebee.online/$SLUG/ already exists. To update a live lesson, see PLAYBOOK.md > Updating a live lesson."; exit 1; }
echo "$SLUG" > "$LOCK"
say "1. Unpacking $SRC"
rm -rf "$SDIR/$SLUG"; mkdir -p "$SDIR/$SLUG"; TMP=$(mktemp -d)
case "$SRC" in
  *.zip) unzip -q "$SRC" -d "$TMP" ;;
  *.html|*.htm) cp "$SRC" "$TMP/index.html" ;;
  *) [ -d "$SRC" ] || { echo "no such folder or file: $SRC"; rm -f "$LOCK"; exit 1; }; cp -a "$SRC/." "$TMP/" ;;
esac
IDX=$(find "$TMP" -maxdepth 3 -name index.html -not -path '*/__MACOSX/*' | awk '{print length, $0}' | sort -n | head -1 | cut -d' ' -f2-)
[ -n "$IDX" ] || { H=$(find "$TMP" -maxdepth 2 -name '*.html' | head -1); [ -n "$H" ] && mv "$H" "$(dirname "$H")/index.html" && IDX="$(dirname "$H")/index.html"; }
[ -n "$IDX" ] || { echo "no index.html (or any .html) in $SRC"; rm -f "$LOCK"; exit 1; }
cp -a "$(dirname "$IDX")/." "$SDIR/$SLUG/"; rm -rf "$TMP"
find "$SDIR/$SLUG" -name '.*' -prune -exec rm -rf {} + 2>/dev/null || true

say "2. Snapshot of the kit (for --reject)"
rm -rf "$SHIP"; mkdir -p "$SHIP/backup" "$SHIP/shots"
cp "$KIT/registry.json" "$SHIP/backup/registry.json"; cp "$SITE/data/log.json" "$SHIP/backup/log.json"
[ -f "$SITE/content/$SLUG.md" ] && cp "$SITE/content/$SLUG.md" "$SHIP/backup/notes.md"

say "3. House style and passport"
node "$KIT/04-lessons/house-style.mjs" "$SDIR/$SLUG" --write
if node -e "process.exit(require('$KIT/registry.json').items.some(i=>i.slug==='$SLUG')?0:1)"; then
  ( cd "$KIT/02-seo-routing" && node build.mjs >/dev/null )
  [ -f "$SDIR/$SLUG/ayebee.json" ] || cp "$KIT/02-seo-routing/out/passports/$SLUG.ayebee.json" "$SDIR/$SLUG/ayebee.json"
  echo "planned lesson: passport from the registry stub"
else
  node "$KIT/04-lessons/draft-passport.mjs" "$SDIR/$SLUG" "$SLUG" ${BOX:+--box "$BOX"}
fi

say "4. Private preview on 127.0.0.1:$PORT (not reachable from outside)"
docker rm -f ayebee-lesson-preview >/dev/null 2>&1 || true
docker run -d --rm --name ayebee-lesson-preview -p "127.0.0.1:$PORT:80" -v "$SDIR:/usr/share/nginx/html:ro" nginx:1.27-alpine >/dev/null
trap 'docker rm -f ayebee-lesson-preview >/dev/null 2>&1 || true' EXIT
for i in $(seq 1 15); do curl -sf "http://127.0.0.1:$PORT/$SLUG/" >/dev/null && break; sleep 1; done

say "5. Ingest: registry record, notes, screenshot, log"
( cd "$SITE" && node scripts/ingest.mjs "http://127.0.0.1:$PORT/$SLUG/" --as "https://lessons.ayebee.online/$SLUG/" --slug "$SLUG" ${BOX:+--box "$BOX"} --write ) || {
  echo; echo "Ingest stopped (usually: no one-liner, too long, or an em dash). Fix $SDIR/$SLUG/ayebee.json and re-run:"
  echo "  sudo $0 $SLUG $SDIR/$SLUG ${BOX:+--box $BOX}"; restore; rm -f "$LOCK"; exit 1; }

say "6. Bar, canonical, JSON-LD"
( cd "$KIT/02-seo-routing" && node build.mjs >/dev/null )
node "$KIT/04-lessons/prepare-lesson.mjs" "$SLUG" "$SDIR/$SLUG" --old-base "/$SLUG/" --backup "$BDIR/$SLUG-$(date +%Y%m%d%H%M%S).orig" --write | tee "$SHIP/prepare.txt"

packet || true
