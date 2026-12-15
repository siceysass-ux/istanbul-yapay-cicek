#!/bin/bash
# Kullanim: cicek-restore.sh <yedek-adi>   (DRY_RUN=1 ile sadece plani yazdirir)
# Once otomatik "pre-restore" yedegi alir, sonra DB + public + kodu o ana dondurur ve uygulamayi yeniden baslatir.
set -u
NAME="${1:-}"
[[ "$NAME" =~ ^[0-9]{8}-[0-9]{6}-(auto|manual|pre-restore)$ ]] || { echo "gecersiz yedek adi"; exit 2; }

HOME_DIR="$(cd ~ && pwd)"
SITE="${CICEK_SITE:-$HOME_DIR/domains/cicekyapay.com}"
DB="${CICEK_DB:-$SITE/database/dev.db}"
ROOT="${CICEK_BACKUP_ROOT:-$HOME_DIR/backups/cicekyapay}"
SRC="$ROOT/$NAME"
CUR="$(readlink -f "$SITE/hbuilds/current")/nodejs"
HERE="$(cd "$(dirname "$0")" && pwd)"
DRY="${DRY_RUN:-0}"
STATUS="$ROOT/restore.status"
LOG="$ROOT/restore.log"

[ -f "$SRC/db.sqlite" ] && [ -d "$SRC/public" ] || { echo "yedek eksik/bozuk: $SRC"; exit 2; }
[ "$(/usr/bin/sqlite3 "$SRC/db.sqlite" 'PRAGMA integrity_check;')" = "ok" ] || { echo "yedekteki veritabani bozuk"; exit 2; }

say() { echo "[$(date +%H:%M:%S)] $*" | tee -a "$LOG"; }
setstatus() { [ "$DRY" = 1 ] || echo "$1 $NAME $(date -Iseconds)" > "$STATUS"; }
die() { say "HATA: $1"; setstatus failed; exit 1; }

: > "$LOG"
setstatus running
say "Geri yukleme basladi: $NAME (dry=$DRY)"

if [ "$DRY" = 1 ]; then
  say "[dry] pre-restore yedegi alinacak"
  say "[dry] DB: $SRC/db.sqlite -> $DB"
  say "[dry] public: rsync --delete $SRC/public/ -> $CUR/public/ ($(find "$SRC/public" -type f | wc -l) dosya)"
  [ -f "$SRC/code.tar.gz" ] && say "[dry] kod: $SRC/code.tar.gz -> $CUR (.next once .next.pre-restore'a tasinir)"
  say "[dry] uygulama yeniden baslatilacak"
  exit 0
fi

say "Guvenlik yedegi aliniyor..."
/bin/bash "$HERE/cicek-backup.sh" pre-restore >> "$LOG" 2>&1 || die "guvenlik yedegi alinamadi, islem iptal"

say "Veritabani geri yukleniyor..."
cp "$SRC/db.sqlite" "$DB.restore.tmp" || die "DB kopyalanamadi"
rm -f "$DB-wal" "$DB-shm"
mv -f "$DB.restore.tmp" "$DB" || die "DB degistirilemedi"

say "Gorseller ve statik dosyalar geri yukleniyor..."
/usr/bin/rsync -a --delete "$SRC/public/" "$CUR/public/" || die "public geri yuklenemedi"

if [ -f "$SRC/code.tar.gz" ]; then
  say "Site kodu geri yukleniyor..."
  rm -rf "$CUR/.next.pre-restore"
  [ -d "$CUR/.next" ] && mv "$CUR/.next" "$CUR/.next.pre-restore"
  /bin/tar -xzf "$SRC/code.tar.gz" -C "$CUR" || { [ -d "$CUR/.next.pre-restore" ] && mv "$CUR/.next.pre-restore" "$CUR/.next"; die "kod acilamadi, eski kod geri konuldu"; }
fi

mkdir -p "$CUR/tmp"; touch "$CUR/tmp/restart.txt"
say "Uygulama yeniden baslatiliyor."
setstatus done
say "Tamamlandi."
