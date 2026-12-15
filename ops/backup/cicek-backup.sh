#!/bin/bash
# Kullanim: cicek-backup.sh [auto|manual|pre-restore]
# Veritabani + public (urun gorselleri vb.) + site kodu yedegi alir.
# public klasoru rsync --link-dest ile hardlink'lenir: her yedek tam gorunur, disk kullanimi artimli.
set -u
TAG="${1:-manual}"
case "$TAG" in auto|manual|pre-restore) ;; *) echo "gecersiz etiket"; exit 2;; esac

HOME_DIR="$(cd ~ && pwd)"
SITE="${CICEK_SITE:-$HOME_DIR/domains/cicekyapay.com}"
DB="${CICEK_DB:-$SITE/database/dev.db}"
ROOT="${CICEK_BACKUP_ROOT:-$HOME_DIR/backups/cicekyapay}"
CUR="$(readlink -f "$SITE/hbuilds/current")/nodejs"
mkdir -p "$ROOT"

exec 9>"$ROOT/.lock"
/usr/bin/flock -n 9 || { echo "Baska bir yedekleme/geri yukleme calisiyor."; exit 3; }

TS="$(date +%Y%m%d-%H%M%S)"
NAME="$TS-$TAG"
TMP="$ROOT/$NAME.tmp"
rm -rf "$TMP"; mkdir -p "$TMP"
fail() { echo "HATA: $1"; rm -rf "$TMP"; exit 1; }

[ -f "$DB" ] || fail "veritabani bulunamadi: $DB"
[ -d "$CUR/public" ] || fail "public bulunamadi: $CUR"

/usr/bin/sqlite3 "$DB" ".backup '$TMP/db.sqlite'" || fail "veritabani yedegi alinamadi"
[ "$(/usr/bin/sqlite3 "$TMP/db.sqlite" 'PRAGMA integrity_check;')" = "ok" ] || fail "veritabani yedegi bozuk"

PREV="$(ls -1d "$ROOT"/[0-9]*-*/ 2>/dev/null | grep -v '\.tmp/' | tail -1)"
/usr/bin/rsync -a ${PREV:+--link-dest="${PREV}public"} "$CUR/public/" "$TMP/public/" || fail "gorseller kopyalanamadi"

/bin/tar -czf "$TMP/code.tar.gz" -C "$CUR" \
  --exclude=./node_modules --exclude=./public --exclude=./console.log --exclude=./stderr.log --exclude=./tmp \
  --exclude='./.next/cache' . || fail "kod yedegi alinamadi"

VERSION="$(basename "$(dirname "$CUR")")"
PRODUCTS="$(/usr/bin/sqlite3 "$TMP/db.sqlite" 'SELECT count(*) FROM Product;' 2>/dev/null || echo 0)"
ORDERS="$(/usr/bin/sqlite3 "$TMP/db.sqlite" 'SELECT count(*) FROM "Order";' 2>/dev/null || echo 0)"
FILES="$(find "$TMP/public" -type f | wc -l)"
SIZE_KB="$(du -sk "$TMP" | cut -f1)"
printf '{"name":"%s","tag":"%s","createdAt":"%s","version":"%s","products":%s,"orders":%s,"publicFiles":%s,"sizeKb":%s}\n' \
  "$NAME" "$TAG" "$(date -Iseconds)" "$VERSION" "$PRODUCTS" "$ORDERS" "$FILES" "$SIZE_KB" > "$TMP/meta.json"

mv "$TMP" "$ROOT/$NAME"

prune() { ls -1d "$ROOT"/*-"$1" 2>/dev/null | sort | head -n "-$2" | xargs -r rm -rf; }
prune auto 14
prune manual 20
prune pre-restore 10

echo "OK $NAME"
