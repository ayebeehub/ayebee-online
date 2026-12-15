#!/usr/bin/env bash
# Switches a moved app's old address to a permanent 301 and points ayebee.online at the new one.
#
#   sudo TRAEFIK_DYNAMIC=/path/to/traefik/dynamic ./cutover.sh rentagpu
#
# TRAEFIK_DYNAMIC is Traefik's file-provider directory (RUNBOOK Day 1, step 2). Refuses to run unless the
# new address passes verify.sh. Undo: set the cutover back to false in 02-seo-routing/config.json and re-run
# the build + copy steps below (the redirect file hot-reloads).
set -euo pipefail
SLUG="${1:?usage: cutover.sh <slug>}"
KIT="$(cd "$(dirname "$0")/.." && pwd)"
DYN="${TRAEFIK_DYNAMIC:?set TRAEFIK_DYNAMIC to the Traefik dynamic config directory}"
STATIC=/docker/static-ayebeeonline

read -r NEW_URL OLD_URL OLD_HOST OLD_BASE < <(node "$KIT/08-launch/kit.mjs" facts "$SLUG")
[ "$OLD_URL" != "-" ] || { echo "$SLUG has no legacy address to redirect"; exit 1; }

echo "== 1. New address must pass first"
"$KIT/05-base-path/verify.sh" "$NEW_URL"

echo "== 2. Switching the cutover on"
node "$KIT/08-launch/kit.mjs" cutover "$SLUG"
NEW_HOSTPATH="${NEW_URL#https://}"
node "$KIT/08-launch/kit.mjs" log "$SLUG" "Moved to ${NEW_HOSTPATH%/}."

echo "== 3. Rebuilding the site (links, markup and sitemaps now use $NEW_URL)"
( cd "$KIT/03-site" && npm run build )

echo "== 4. Deploying"
rsync -a --delete --exclude api/.env "$KIT/03-site/release/" "$STATIC/"
cp "$KIT/03-site/release/traefik/ayebee-online-redirects.yml" "$DYN/"
sleep 3

echo "== 5. Checking the redirect"
LOC=$(curl -sI "${OLD_URL}x/?probe=1" | tr -d '\r' | awk 'tolower($1)=="location:"{print $2}')
CODE=$(curl -s -o /dev/null -w '%{http_code}' "${OLD_URL}x/?probe=1")
echo "  ${OLD_URL}x/?probe=1 -> $CODE $LOC"
if [ "$CODE" = 301 ] && [ "$LOC" = "${NEW_URL}x/?probe=1" ]; then echo "  OK: path and query carried over"
else echo "  CHECK: expected 301 to ${NEW_URL}x/?probe=1 (is TRAEFIK_DYNAMIC right, and does Traefik watch it?)"; exit 1; fi
curl -s https://ayebee.online/make/$SLUG/ | grep -q "$NEW_URL" && echo "  OK: ayebee.online/make/$SLUG/ links to the new address"

echo
echo "Done. Commit the kit (config.json, log.json). In a week, if the logs are clean, remove the old container's"
echo "Host(\`$OLD_HOST\`) labels; keep the redirect for at least a year."
