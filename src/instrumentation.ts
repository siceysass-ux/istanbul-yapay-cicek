export async function register() {
  // Bu koşul derlemede sabitlenir; edge paketine Node modülleri girmez.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    console.log("[assets] instrumentation register çalıştı");
    const { restoreMissingPublicAssets } = await import("./lib/restore-public-assets");
    // Açılışı bekletmeden arka planda çalışır.
    restoreMissingPublicAssets().catch((err) => console.error("[assets] geri yükleme başarısız:", err));
  }
}
