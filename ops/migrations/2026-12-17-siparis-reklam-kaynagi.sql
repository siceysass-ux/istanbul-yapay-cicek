-- Siparişe reklam kaynağı (UTM) alanları — prisma/schema.prisma'daki Order modeliyle aynı.
--
-- SIRA ÖNEMLİ: Bu betik, yeni kod canlıya alınmadan ÖNCE çalıştırılmalı. Yeni Prisma istemcisi
-- bu sütunları okur; sütunlar yoksa sipariş/admin sayfaları "no such column" hatası verir.
-- Eski kod bu sütunları hiç okumadığı için, betiği önce çalıştırmak canlı siteyi bozmaz.
--
-- Yalnızca boş (NULL) sütun ekler; mevcut veriye dokunmaz.
-- Canlıya 2026-12-17'de uygulandı. src/lib/prisma.ts (ensureSchema) da eksikse aynı sütunları
-- uygulama açılışında ekler; bu betik yalnızca kodu yüklemeden önce elle eklemek içindir.
--
-- Sunucuda:
--   önce yedek: ops/backup/cicek-backup.sh manual   (ya da admin > Yedekler'den yedek al)
--   sqlite3 ~/domains/cicekyapay.com/database/dev.db < 2026-12-17-siparis-reklam-kaynagi.sql
--   sqlite3 ~/domains/cicekyapay.com/database/dev.db 'PRAGMA table_info("Order");' | grep -c utm   # 5 çıkmalı

ALTER TABLE "Order" ADD COLUMN "utmSource" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmMedium" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmCampaign" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmContent" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmTerm" TEXT;
ALTER TABLE "Order" ADD COLUMN "landingPage" TEXT;
ALTER TABLE "Order" ADD COLUMN "adClickAt" DATETIME;
