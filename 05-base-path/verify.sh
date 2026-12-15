#!/usr/bin/env bash
# Checks one app under its new base path before its 301 is switched on.
#   ./verify.sh https://tools.ayebee.online/abass/
# Exit code 0 = all checks passed.
set -u
URL="${1:?usage: verify.sh <new-url-with-trailing-slash>}"
case "$URL" in */) ;; *) URL="$URL/";; esac
ORIGIN=$(printf '%s' "$URL" | sed -E 's#^(https?://[^/]+).*#\1#')
BASE=$(printf '%s' "$URL" | sed -E 's#^https?://[^/]+##')
fail=0
ok()  { printf '  ok    %s\n' "$1"; }
bad() { printf '  FAIL  %s\n' "$1"; fail=1; }

echo "Checking $URL (base path $BASE)"
TMP=$(mktemp)
code=$(curl -sS -o "$TMP" -w '%{http_code}' "$URL")
[ "$code" = 200 ] && ok "page returns 200" || bad "page returned $code"

if grep -qi 'ayebee\.xyz' "$TMP"; then bad "HTML still mentions ayebee.xyz:"; grep -oi '[^"'"'"' ]*ayebee\.xyz[^"'"'"' ]*' "$TMP" | sort -u | head -10 | sed 's/^/          /'; else ok "no ayebee.xyz references"; fi

canon=$(grep -oiE '<link[^>]+rel="canonical"[^>]*>' "$TMP" | grep -oiE 'href="[^"]+"' | head -1 | cut -d'"' -f2)
if [ -z "$canon" ]; then bad "no canonical link"; elif [ "$canon" = "$URL" ]; then ok "canonical = $canon"; else bad "canonical is $canon"; fi

grep -q 'ayebee.online/bar.js' "$TMP" && ok "AyeBee bar script present" || bad "AyeBee bar script missing"

# every src/href on the page that is same-origin or relative
refs=$(grep -oE '(src|href)="[^"#]+"' "$TMP" | cut -d'"' -f2 | grep -vE '^(https?:)?//|^(mailto|tel|data|javascript):' | sort -u)
n=0; broken=0
for r in $refs; do
  case "$r" in
    /*) full="$ORIGIN$r"
        case "$r" in "$BASE"*|/) ;; *) bad "root-relative ref outside base path: $r";; esac ;;
    *)  full="$URL$r" ;;
  esac
  c=$(curl -sS -o /dev/null -w '%{http_code}' -L "$full")
  n=$((n+1))
  if [ "$c" != 200 ]; then bad "$c  $full"; broken=$((broken+1)); fi
done
[ "$broken" = 0 ] && ok "$n same-origin assets on the page all return 200"

if printf '%s' "$URL" | grep -q seemymoney; then
  curl -sSI "$URL" | grep -qi '^x-robots-tag: *noindex' && ok "X-Robots-Tag noindex present" || bad "X-Robots-Tag noindex missing"
fi
rm -f "$TMP"
[ "$fail" = 0 ] && echo "PASS" || echo "FAIL: fix the lines above before switching on the 301"
exit $fail
