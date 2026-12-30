#!/bin/sh
# GECOOS AC 客户端缓存同步；配置示例：/etc/maofan/gecoos.json {"url":"http://127.0.0.1:8080","password":"..."}
CFG=/etc/maofan/gecoos.json
OUT=/tmp/maofan-gecoos.json
TMP=/tmp/maofan-gecoos.json.$$
LOCK=/tmp/maofan-gecoos.lock
[ -f "$CFG" ] || exit 0
mkdir "$LOCK" 2>/dev/null || exit 0
trap 'rm -rf "$LOCK" "$TMP"' EXIT
BASE=$(jsonfilter -i "$CFG" -e '@.url' 2>/dev/null)
PASS=$(jsonfilter -i "$CFG" -e '@.password' 2>/dev/null)
[ -n "$BASE" ] && [ -n "$PASS" ] || exit 0
BASE=${BASE%/}
rand=$(wget -q -O- --timeout=5 --tries=1 "$BASE/api/getrandom" 2>/dev/null | jsonfilter -e '@.random' 2>/dev/null)
[ -n "$rand" ] || exit 0
hash=$(printf '%s' "${rand}${PASS}" | md5sum | awk '{print $1}')
tok=$(wget -q -O- --timeout=5 --tries=1 --header='Content-Type: application/json' \
	--post-data="{\"password\":\"$hash\"}" "$BASE/api/sysauth" 2>/dev/null | jsonfilter -e '@.token' 2>/dev/null)
[ -n "$tok" ] || exit 0
wget -q -O "$TMP" --timeout=8 --tries=1 --header="sysauth: $tok" \
	"$BASE/api/stasearch?numperpage=500&pagenum=1" 2>/dev/null || exit 0
grep -q '"stalist"' "$TMP" 2>/dev/null || exit 0
mv -f "$TMP" "$OUT"
