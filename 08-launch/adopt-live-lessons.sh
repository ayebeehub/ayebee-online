#!/usr/bin/env bash
# Brings the four lessons already live on lessons.ayebee.online (served by the pre-kit nginx container) into the
# kit's shared lessons folder, so the static-ayebeeonline container can take the host over with no gap.
#
#   sudo ./adopt-live-lessons.sh                 # 1. before the shelf deploy: snapshot, hash check, prepare, install
#   sudo ./adopt-live-lessons.sh --check         # 2. after the shelf deploy: prove the new container serves everything
#   options for step 1: --from <web-root>  (use these files instead of finding the old container)
#                       --accept-hash-mismatch   (go on although a file differs from the hash AB recorded)
#
# Step 1 changes no traffic: the old container keeps serving until static-ayebeeonline starts (its lessons router
# has priority 50, the old one the default ~29). Needs docker, node 20+, curl, sha256sum. Run inside the kit.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"
HOST=lessons.ayebee.online
cfg() { node -e "const c=require('$KIT/02-seo-routing/config.json');console.log((c.lessonHosting||{})['$1']||'$2')"; }
LDIR=$(cfg dir /docker/ayebee-lessons); BDIR=$(cfg backupDir /docker/ayebee-lessons-backup)
STAMP=$(date +%Y%m%d%H%M%S)
say() { printf '\n== %s\n' "$*"; }

# old folder | registry slug | new folder | sha256 prefix AB recorded (22 Nov 2026) | extra house-style replacements
MAP=(
  "ai-transformers-explained|ai-transformers-explained|ai-transformers-explained|45ba0653|"
  "isaaca-cybersecurity-fundamentals|cybersecurity-fundamentals|cybersecurity-fundamentals|484bff56| supplied by the learner=>"
  "neville-goddard-summary|neville-goddard-summary|neville-goddard-summary|14194104|"
  "neville-goddard-imagination-in-practice|neville-goddard-imagination-in-practice|neville-goddard-imagination-in-practice|34e33dd0|"
)

if [ "${1:-}" = "--check" ]; then
  fail=0
  say "Lessons home and redirects"
  t=$(curl -s "https://$HOST/" | grep -o '<title>[^<]*' | head -1 | sed 's/<title>//')
  case "$t" in *"AyeBee Lessons"*) echo "  ok    / is the Lessons home ($t)";; *) echo "  FAIL  / title is '$t' (old container still answering? check: docker inspect static-ayebeeonline, priority 50)"; fail=1;; esac
  c=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "https://$HOST/index.html"); [ "${c%% *}" = 301 ] && echo "  ok    /index.html -> 301" || { echo "  FAIL  /index.html -> $c"; fail=1; }
  c=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "https://$HOST/isaaca-cybersecurity-fundamentals/x/?probe=1")
  [ "$c" = "301 https://$HOST/cybersecurity-fundamentals/x/?probe=1" ] && echo "  ok    old cybersecurity URL 301s with path and query" || { echo "  FAIL  old cybersecurity URL -> $c"; fail=1; }
  c=$(curl -s -o /dev/null -w '%{http_code}' "https://$HOST/no-such-lesson/"); [ "$c" = 404 ] && echo "  ok    unknown path -> 404 page" || { echo "  FAIL  unknown path -> $c"; fail=1; }
  for row in "${MAP[@]}"; do IFS='|' read -r OLD SLUG NEW SHA REP <<<"$row"
    say "$SLUG"; "$KIT/05-base-path/verify.sh" "https://$HOST/$NEW/" || fail=1
    curl -sf "https://$HOST/$NEW/ayebee.json" >/dev/null && echo "  ok    passport answers" || { echo "  FAIL  no passport"; fail=1; }
  done
  say "Old container"
  for c in $(docker ps -q); do n=$(docker inspect "$c" --format '{{.Name}}' | sed 's#^/##'); [ "$n" = static-ayebeeonline ] && continue
    if docker inspect "$c" --format '{{json .Config.Labels}}' | grep -q "$HOST"; then
      wd=$(docker inspect "$c" --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}')
      echo "  $n still runs but no longer gets traffic. Keep it 7 days as the rollback, then: cd ${wd:-<its folder>} && docker compose down"; fi; done
  [ "$fail" = 0 ] && echo -e "\nPASS: lessons.ayebee.online is served by the kit." || echo -e "\nFAIL: see above. Rollback: set abo-lessons priority to 1 in /docker/static-ayebeeonline/docker-compose.yml and docker compose up -d (the old container wins again)."
  exit $fail
fi

FROM=""; ACCEPT=0
while [ $# -gt 0 ]; do case "$1" in --from) FROM="${2:?}"; shift 2;; --accept-hash-mismatch) ACCEPT=1; shift;; *) echo "unknown option $1"; exit 1;; esac; done
mkdir -p "$LDIR" "$BDIR"
SNAP="$BDIR/pre-kit-lessons-$STAMP"; mkdir -p "$SNAP"

if [ -n "$FROM" ]; then
  say "Snapshot of $FROM"; cp -a "$FROM/." "$SNAP/"
else
  say "Finding the container that serves $HOST today"
  CID=""
  for c in $(docker ps -q); do
    n=$(docker inspect "$c" --format '{{.Name}}' | sed 's#^/##'); [ "$n" = static-ayebeeonline ] && continue
    if docker inspect "$c" --format '{{json .Config.Labels}}' | grep -q "Host(\\\\u0060$HOST\\\\u0060)\|Host(\`$HOST\`)"; then CID="$c"; break; fi
  done
  [ -n "$CID" ] || { echo "No running container has a Traefik rule for $HOST. Re-run with --from <folder that holds the four lesson folders>."; exit 1; }
  NAME=$(docker inspect "$CID" --format '{{.Name}}' | sed 's#^/##')
  echo "container: $NAME ($(docker inspect "$CID" --format '{{.Config.Image}}'))"
  echo "compose folder: $(docker inspect "$CID" --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}')"
  docker inspect "$CID" --format '{{range $k,$v := .Config.Labels}}{{$k}}={{$v}}{{"\n"}}{{end}}' | grep -E 'routers\.[^.]+\.(rule|priority)=' | sed 's/^/  label: /'
  SRC=$(docker inspect "$CID" --format '{{range .Mounts}}{{if or (eq .Destination "/usr/share/nginx/html") (eq .Destination "/srv") (eq .Destination "/usr/local/apache2/htdocs")}}{{.Source}}{{end}}{{end}}')
  say "Snapshot of the live files (kept as the rollback copy): $SNAP"
  if [ -n "$SRC" ]; then echo "web root (bind mount): $SRC"; cp -a "$SRC/." "$SNAP/"; else docker cp "$CID:/usr/share/nginx/html/." "$SNAP/"; fi
fi

say "Hash check against what AB recorded"
bad=0
for row in "${MAP[@]}"; do IFS='|' read -r OLD SLUG NEW SHA REP <<<"$row"
  f="$SNAP/$OLD/index.html"; [ -f "$f" ] || { echo "  MISSING  $OLD/index.html"; bad=1; continue; }
  fs=$(sha256sum "$f" | cut -c1-64); ls=$( (curl -s -m 15 "https://$HOST/$OLD/" || true) | sha256sum | cut -c1-64)
  if [ "${fs:0:8}" = "$SHA" ] || [ "${ls:0:8}" = "$SHA" ]; then echo "  ok        $OLD  ($SHA…)"; else echo "  DIFFERENT $OLD  recorded $SHA…, file ${fs:0:8}…, live ${ls:0:8}…"; bad=1; fi
done
if [ "$bad" = 1 ] && [ "$ACCEPT" = 0 ]; then echo; echo "Stopping: a lesson differs from the recorded hash (it may have been updated since). Ask AB, then re-run with --accept-hash-mismatch."; exit 1; fi

( cd "$KIT/02-seo-routing" && node build.mjs >/dev/null )   # passport stubs for prepare-lesson
for row in "${MAP[@]}"; do IFS='|' read -r OLD SLUG NEW SHA REP <<<"$row"
  say "$SLUG: /$OLD/ -> /$NEW/"
  WORK="$BDIR/.work-$NEW-$STAMP"; mkdir -p "$WORK"; cp -a "$SNAP/$OLD/." "$WORK/"
  if [ -n "$REP" ]; then node "$KIT/04-lessons/house-style.mjs" "$WORK" --replace "$REP" --write
  else node "$KIT/04-lessons/house-style.mjs" "$WORK" --write; fi
  node "$KIT/04-lessons/prepare-lesson.mjs" "$SLUG" "$WORK" --old-base "/$OLD/" --backup "$BDIR/$NEW-$STAMP.orig" --write
  [ -d "$LDIR/$NEW" ] && mv "$LDIR/$NEW" "$BDIR/$NEW-$STAMP.prev"
  mv "$WORK" "$LDIR/$NEW"; chmod -R a+rX "$LDIR/$NEW"
done

say "Registry: launch dates, ship log, and the cybersecurity 301"
for row in "${MAP[@]}"; do IFS='|' read -r OLD SLUG NEW SHA REP <<<"$row"
  if [ "$OLD" != "$NEW" ]; then node "$KIT/08-launch/kit.mjs" cutover "$SLUG"; node "$KIT/08-launch/kit.mjs" log "$SLUG" "Moved to $HOST/$NEW."
  else node "$KIT/08-launch/kit.mjs" launch "$SLUG"; fi
done

cat <<EOT

Installed in $LDIR: $(ls "$LDIR" | tr '\n' ' ')
Nothing has changed for visitors yet. Next:
  1. Fill the nulls in each $LDIR/<folder>/ayebee.json you can from the lesson itself (cybersecurity: stages, time, level)
  2. Deploy the shelf (RUNBOOK Day 2, steps 1 to 3). The moment static-ayebeeonline starts, it serves $HOST.
  3. sudo $KIT/08-launch/adopt-live-lessons.sh --check
EOT
