#!/usr/bin/env bash
# Moves a static lesson from its old ayebee.xyz container into the shared lessons folder
# (/docker/ayebee-lessons/<folder>/), where the static-ayebeeonline container serves it at its registry URL.
# The old address keeps working: nothing is redirected until cutover.sh. Needs the shelf deployed (RUNBOOK Day 2).
#
#   sudo ./move-lesson.sh rentagpu
#   sudo ./move-lesson.sh imagen
#   sudo ./move-lesson.sh <slug> --from /path/to/files     # use these files instead of finding the old container
#
# Run from anywhere inside ayebee-online-kit on the VPS. Needs docker, node 20+, curl.
set -euo pipefail
SLUG="${1:?usage: move-lesson.sh <slug> [--from <dir>]}"; shift || true
FROM=""; [ "${1:-}" = "--from" ] && FROM="${2:?--from needs a folder}"
KIT="$(cd "$(dirname "$0")/.." && pwd)"
say() { printf '\n== %s\n' "$*"; }

say "Registry facts for $SLUG"
read -r NEW_URL OLD_URL OLD_HOST OLD_BASE < <(node "$KIT/08-launch/kit.mjs" facts "$SLUG")
[ "$OLD_HOST" = "-" ] && OLD_HOST=""
LDIR=$(node -e "const c=require('$KIT/02-seo-routing/config.json');console.log((c.lessonHosting||{}).dir||'/docker/ayebee-lessons')")
BDIR=$(node -e "const c=require('$KIT/02-seo-routing/config.json');console.log((c.lessonHosting||{}).backupDir||'/docker/ayebee-lessons-backup')")
FOLDER=$(printf '%s' "$NEW_URL" | sed -E 's#^https?://[^/]+/([^/]+)/?.*#\1#')
DEST="$LDIR/$FOLDER"
echo "new: $NEW_URL   old: $OLD_URL   folder: $DEST"
[ -n "$FOLDER" ] && [ "$FOLDER" != "$NEW_URL" ] || { echo "$SLUG's registry URL has no folder (expected https://lessons.ayebee.online/<folder>/)"; exit 1; }
docker ps --format '{{.Names}}' | grep -qx static-ayebeeonline || { echo "static-ayebeeonline is not running: deploy the shelf first (RUNBOOK Day 2)"; exit 1; }
( cd "$KIT/02-seo-routing" && node build.mjs >/dev/null )   # fresh passport stub for prepare-lesson

TMP=$(mktemp -d)
if [ -n "$FROM" ]; then
  say "Copying files from $FROM"
  cp -a "$FROM/." "$TMP/"
else
  say "Finding the container that serves $OLD_HOST"
  CID=""
  for c in $(docker ps -q); do
    if docker inspect "$c" --format '{{json .Config.Labels}}' | grep -q "Host(\\\\u0060$OLD_HOST\\\\u0060)\|Host(\`$OLD_HOST\`)"; then CID="$c"; break; fi
  done
  [ -n "$CID" ] || { echo "No running container has a Traefik rule for $OLD_HOST. Re-run with --from <folder with the lesson files>."; exit 1; }
  NAME=$(docker inspect "$CID" --format '{{.Name}}' | sed 's#^/##'); IMG=$(docker inspect "$CID" --format '{{.Config.Image}}')
  echo "container: $NAME ($IMG)"
  case "$IMG" in nginx*|*httpd*|*caddy*|*static*) ;; *) echo "WARNING: $IMG may not be a static site. If the lesson has a backend, move it by hand (05-base-path/CHECKLIST.md)."; ;; esac
  # the web root: a bind mount if there is one, otherwise copy out of the container
  SRC=$(docker inspect "$CID" --format '{{range .Mounts}}{{if or (eq .Destination "/usr/share/nginx/html") (eq .Destination "/usr/local/apache2/htdocs") (eq .Destination "/srv")}}{{.Source}}{{end}}{{end}}')
  if [ -n "$SRC" ]; then echo "web root (bind mount): $SRC"; cp -a "$SRC/." "$TMP/"
  else echo "web root: copying /usr/share/nginx/html out of the container"; docker cp "$CID:/usr/share/nginx/html/." "$TMP/"; fi
fi
# if the lesson lived under a sub-path on its old host (lessons.ayebee.xyz/image-generation/), take that folder
SUB="${OLD_BASE#/}"; SUB="${SUB%/}"
if [ -n "$SUB" ] && [ -d "$TMP/$SUB" ]; then echo "using the $SUB/ subfolder"; TMP_SITE="$TMP/$SUB"; else TMP_SITE="$TMP"; fi
[ -f "$TMP_SITE/index.html" ] || { echo "No index.html in the copied files ($TMP_SITE). Use --from."; exit 1; }

say "Installing into $DEST"
STAMP=$(date +%Y%m%d%H%M%S)
mkdir -p "$LDIR" "$BDIR"
# prepare in a scratch copy first, so the live folder only ever holds a finished lesson
WORK="$BDIR/.work-$FOLDER-$STAMP"; mkdir -p "$WORK" && cp -a "$TMP_SITE/." "$WORK/"
rm -rf "$TMP"

say "Rewriting paths for $NEW_URL, adding the bar, head markup and passport"
node "$KIT/04-lessons/prepare-lesson.mjs" "$SLUG" "$WORK" --old-base "$OLD_BASE" --backup "$BDIR/$FOLDER-$STAMP.orig" --write
if [ -d "$DEST" ]; then mv "$DEST" "$BDIR/$FOLDER-$STAMP.prev"; fi
mv "$WORK" "$DEST"
chmod -R a+rX "$DEST"
for i in $(seq 1 10); do [ "$(curl -s -o /dev/null -w '%{http_code}' "$NEW_URL")" = 200 ] && break; sleep 2; done

say "Verifying $NEW_URL"
if "$KIT/05-base-path/verify.sh" "$NEW_URL"; then
  echo; echo "Ready. Click through $NEW_URL once (devtools open), fix anything listed under CHECK BY HAND above, then:"
  echo "  sudo $KIT/08-launch/cutover.sh $SLUG"
else
  echo; echo "Not ready: fix the FAIL lines (files are in $DEST, untouched copy in $BDIR/$FOLDER-$STAMP.orig), then re-run verify.sh."
  exit 1
fi
