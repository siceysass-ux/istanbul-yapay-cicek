import { PrismaClient } from "@prisma/client";
import { existsSync, mkdirSync, copyFileSync, statSync, writeFileSync } from "fs";
import { dirname, join } from "path";

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined;
};

const DB_SEED_VERSION = "eos-camera-v5";

function ensurePersistentSqliteDb(url: string) {
  if (!url.startsWith("file:/")) return;
  const targetPath = url.slice("file:".length);
  try {
    const markerPath = join(dirname(targetPath), `.seed-${DB_SEED_VERSION}`);
    // Yalnızca veritabanı hiç yoksa (ya da boş bir dosyaysa) ilk kurulum kopyası yapılır.
    // Var olan canlı veritabanı hiçbir koşulda yerel dev.db ile ezilmez.
    const needsSeed = !existsSync(targetPath) || statSync(targetPath).size < 4096;
    if (!needsSeed) {
      if (!existsSync(markerPath)) writeFileSync(markerPath, new Date().toISOString(), "utf8");
      return;
    }
    const candidates = [
      join(process.cwd(), "prisma", "dev.db"),
      join(process.cwd(), "..", "..", "prisma", "dev.db"),
    ];
    const seedDb = candidates.find((p) => existsSync(p) && statSync(p).size >= 4096);
    if (seedDb) {
      mkdirSync(dirname(targetPath), { recursive: true });
      copyFileSync(seedDb, targetPath);
      writeFileSync(markerPath, new Date().toISOString(), "utf8");
    }
  } catch {
    // Ignore FS errors on read-only environments
  }
}

/**
 * Canlı sunucuda migration adımı yok (kalıcı SQLite dosyası). Şemaya sonradan
 * eklenen kolonları ilk sorgudan önce bir kez kontrol edip eksikse ekler.
 */
let schemaReady: Promise<void> | null = null;

function ensureSchema(base: PrismaClient): Promise<void> {
  schemaReady ??= (async () => {
    try {
      const cols = await base.$queryRawUnsafe<{ name: string }[]>(
        `PRAGMA table_info("Product")`
      );
      if (cols.length > 0 && !cols.some((c) => c.name === "sortOrder")) {
        await base.$executeRawUnsafe(
          `ALTER TABLE "Product" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0`
        );
        await base.$executeRawUnsafe(
          `CREATE INDEX IF NOT EXISTS "Product_sortOrder_idx" ON "Product"("sortOrder")`
        );
        console.log("[prisma] Product.sortOrder kolonu eklendi");
      }
      // Sipariş: ön bilgilendirme nüshası ve sözleşme onay kaydı (2026-12)
      const orderCols = await base.$queryRawUnsafe<{ name: string }[]>(
        `PRAGMA table_info("Order")`
      );
      if (orderCols.length > 0) {
        const add: [string, string][] = [
          ["preInfo", "TEXT"],
          ["customerName", "TEXT"],
          ["couponCode", "TEXT"],
          ["contractAcceptedAt", "DATETIME"],
          ["contractIp", "TEXT"],
          // Reklam kaynağı / UTM (2026-12-17, bkz. src/lib/attribution.ts). Canlıya
          // ops/migrations ile de eklendi; burada olması eski bir yedek geri yüklenirse içindir.
          ["utmSource", "TEXT"],
          ["utmMedium", "TEXT"],
          ["utmCampaign", "TEXT"],
          ["utmContent", "TEXT"],
          ["utmTerm", "TEXT"],
          ["landingPage", "TEXT"],
          ["adClickAt", "DATETIME"],
        ];
        for (const [col, type] of add) {
          if (!orderCols.some((c) => c.name === col)) {
            await base.$executeRawUnsafe(`ALTER TABLE "Order" ADD COLUMN "${col}" ${type}`);
            console.log(`[prisma] Order.${col} kolonu eklendi`);
          }
        }
      }
    } catch (err) {
      console.error("[prisma] Şema kontrolü başarısız:", err);
    }
    // Veri düzeltmesi (2026-12): vergi levhası ve Google İşletme Profili'ndeki cadde adı
    // "Merv Cad."; eski kayıtlarda "Merve Cad." yazıyordu. Tekrar çalışsa da zararsız.
    try {
      const n = await base.$executeRawUnsafe(
        `UPDATE "Setting" SET "value" = REPLACE(REPLACE("value", 'Merve Cad. No:73/A, Zeytinburnu', 'Merv Cad. No:73/A, 34025 Zeytinburnu'), 'Merve Cad.', 'Merv Cad.') WHERE "key" = 'address' AND "value" LIKE '%Merve Cad.%'`
      );
      if (n > 0) console.log("[prisma] Adres 'Merv Cad.' olarak düzeltildi");
    } catch (err) {
      console.error("[prisma] Adres düzeltmesi başarısız:", err);
    }
  })();
  return schemaReady;
}

function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  ensurePersistentSqliteDb(url);

  const base = new PrismaClient({
    log: ["error"],
    datasources: { db: { url } },
  });

  return base.$extends({
    query: {
      async $allOperations({ args, query }) {
        await ensureSchema(base);
        return query(args);
      },
    },
  });
}

type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>;

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
