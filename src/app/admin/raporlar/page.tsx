import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { sourceLabel } from "@/lib/attribution";

export const dynamic = "force-dynamic";

const SOLD_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];
const SOURCE_PERIODS = [
  { key: "7", label: "Son 7 gün", days: 7 },
  { key: "30", label: "Son 30 gün", days: 30 },
  { key: "90", label: "Son 90 gün", days: 90 },
  { key: "tum", label: "Tümü", days: null },
] as const;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ donem?: string }>;
}) {
  const { donem } = await searchParams;
  const period = SOURCE_PERIODS.find((p) => p.key === donem) ?? SOURCE_PERIODS[1];
  const since = period.days ? new Date(Date.now() - period.days * 24 * 60 * 60 * 1000) : null;

  const [
    totalRevenue,
    orderCount,
    productCount,
    customerCount,
    lowStockProducts,
    topProductsRaw,
    recentOrders,
    statusBreakdown,
    locationOrders,
    sourceOrders,
  ] = await Promise.all([
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
    }),
    prisma.order.count(),
    prisma.product.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.findMany({
      where: { stock: { lte: 5 } },
      include: { category: true },
      orderBy: { stock: "asc" },
      take: 10,
    }),
    prisma.order.findMany({
      where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
      select: { items: true, total: true },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: true,
      _sum: { total: true },
    }),
    prisma.order.findMany({
      where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      select: { city: true, address: true, total: true },
    }),
    prisma.order.findMany({
      where: { status: { in: SOLD_STATUSES }, ...(since ? { createdAt: { gte: since } } : {}) },
      select: { utmSource: true, utmMedium: true, utmCampaign: true, utmContent: true, total: true },
    }),
  ]);

  // Reklam kaynağı: kaynak + kampanya bazında sipariş ve ciro; reklamsız siparişler tek satırda
  const sourceMap = new Map<
    string,
    { campaign: string; source: string; isAd: boolean; count: number; revenue: number; ads: Map<string, number> }
  >();
  for (const o of sourceOrders) {
    const isAd = Boolean(o.utmSource);
    const key = isAd ? `${o.utmSource}|${o.utmMedium ?? ""}|${o.utmCampaign ?? ""}` : "__reklamsiz__";
    const row = sourceMap.get(key) ?? {
      campaign: isAd ? (o.utmCampaign ?? "(kampanya adı yok)") : "Reklam bağlantısı olmadan",
      source: isAd ? sourceLabel(o.utmSource, o.utmMedium) : "Direkt giriş, Google araması vb.",
      isAd,
      count: 0,
      revenue: 0,
      ads: new Map<string, number>(),
    };
    row.count += 1;
    row.revenue += o.total;
    if (o.utmContent) row.ads.set(o.utmContent, (row.ads.get(o.utmContent) ?? 0) + 1);
    sourceMap.set(key, row);
  }
  const sourceRows = [...sourceMap.values()].sort(
    (a, b) => Number(b.isAd) - Number(a.isAd) || b.revenue - a.revenue
  );
  const adOrders = sourceRows.filter((r) => r.isAd);
  const adOrderCount = adOrders.reduce((s, r) => s + r.count, 0);
  const adRevenue = adOrders.reduce((s, r) => s + r.revenue, 0);

  // Şehir ve ilçe dağılımı: adres "... (İlçe / İl)" biçiminde kaydediliyor
  const norm = (v: string) => {
    const t = v.trim().toLocaleLowerCase("tr-TR");
    return t ? t.charAt(0).toLocaleUpperCase("tr-TR") + t.slice(1) : "";
  };
  const cityMap = new Map<string, { count: number; revenue: number; districts: Map<string, number> }>();
  for (const o of locationOrders) {
    const m = o.address.match(/\(([^()]*?)\s*\/\s*([^()]*?)\)\s*$/);
    const city = norm(o.city ?? m?.[2] ?? "") || "Belirtilmemiş";
    const district = m?.[1] ? norm(m[1]) : "";
    const row = cityMap.get(city) ?? { count: 0, revenue: 0, districts: new Map<string, number>() };
    row.count += 1;
    row.revenue += o.total;
    if (district) row.districts.set(district, (row.districts.get(district) ?? 0) + 1);
    cityMap.set(city, row);
  }
  const cityRows = [...cityMap.entries()]
    .map(([city, r]) => ({
      city,
      count: r.count,
      revenue: r.revenue,
      districts: [...r.districts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
    }))
    .sort((a, b) => b.count - a.count);

  // En çok satan ürünler
  const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};
  for (const order of topProductsRaw) {
    try {
      const items = JSON.parse(order.items) as { name: string; price: number; quantity: number }[];
      for (const item of items) {
        if (!productSales[item.name]) {
          productSales[item.name] = { name: item.name, qty: 0, revenue: 0 };
        }
        productSales[item.name].qty += item.quantity;
        productSales[item.name].revenue += item.price * item.quantity;
      }
    } catch {}
  }
  const topProducts = Object.values(productSales)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Raporlar</h1>
        <p className="text-sm text-muted">Genel performans özeti</p>
      </div>

      {/* KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-primary/10 bg-white/60 p-5">
          <div className="text-sm text-muted">Toplam Ciro</div>
          <div className="font-serif text-2xl font-bold text-primary">{formatPrice(totalRevenue._sum.total ?? 0)}</div>
        </div>
        <div className="rounded-2xl border border-primary/10 bg-white/60 p-5">
          <div className="text-sm text-muted">Sipariş</div>
          <div className="font-serif text-2xl font-bold">{orderCount}</div>
        </div>
        <div className="rounded-2xl border border-primary/10 bg-white/60 p-5">
          <div className="text-sm text-muted">Ürün</div>
          <div className="font-serif text-2xl font-bold">{productCount}</div>
        </div>
        <div className="rounded-2xl border border-primary/10 bg-white/60 p-5">
          <div className="text-sm text-muted">Müşteri</div>
          <div className="font-serif text-2xl font-bold">{customerCount}</div>
        </div>
      </div>

      {/* Reklam kaynağına göre satışlar */}
      <div className="rounded-2xl border border-primary/10 bg-white/60 p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold">Reklam Kaynağına Göre Satışlar</h2>
            <p className="max-w-2xl text-xs text-muted">
              Ödenmiş, hazırlanan, kargodaki ve teslim edilmiş siparişler. Kaynak, müşterinin siparişten
              önceki 30 gün içinde tıkladığı son reklamdır. WhatsApp&apos;tan alınan siparişler ve bu kayıt
              tutulmaya başlamadan önceki siparişler &ldquo;reklam bağlantısı olmadan&rdquo; görünür.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SOURCE_PERIODS.map((p) => (
              <Link
                key={p.key}
                href={`/admin/raporlar?donem=${p.key}`}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  p.key === period.key
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-primary/15 text-muted hover:border-accent/40"
                }`}
              >
                {p.label}
              </Link>
            ))}
          </div>
        </div>
        <p className="mb-3 text-sm">
          Reklamdan gelen: <strong>{adOrderCount} sipariş</strong> · <strong>{formatPrice(adRevenue)}</strong>
        </p>
        {sourceRows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">Bu dönemde satış yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">Kampanya</th>
                  <th className="py-2 pr-4 font-medium">Kaynak</th>
                  <th className="py-2 pr-4 font-medium">Sipariş</th>
                  <th className="py-2 pr-4 font-medium">Ciro</th>
                  <th className="py-2 font-medium">Reklamlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {sourceRows.map((r) => (
                  <tr key={`${r.source}|${r.campaign}`} className={r.isAd ? "" : "text-muted"}>
                    <td className="py-2 pr-4 font-medium">{r.campaign}</td>
                    <td className="py-2 pr-4 text-xs">{r.source}</td>
                    <td className="py-2 pr-4">{r.count}</td>
                    <td className="py-2 pr-4">{formatPrice(r.revenue)}</td>
                    <td className="py-2 text-xs text-muted">
                      {r.ads.size
                        ? [...r.ads.entries()]
                            .sort((a, b) => b[1] - a[1])
                            .map(([ad, n]) => `${ad} (${n})`)
                            .join(", ")
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* En çok satan */}
        <div className="rounded-2xl border border-primary/10 bg-white/60 p-6">
          <h2 className="font-serif text-lg font-semibold mb-4">En Çok Satanlar</h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-muted text-center py-4">Veri yok.</p>
          ) : (
            <div className="space-y-2">
              {topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                    {p.name}
                  </span>
                  <span className="text-muted">{p.qty} adet · {formatPrice(p.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stok az olan */}
        <div className="rounded-2xl border border-primary/10 bg-white/60 p-6">
          <h2 className="font-serif text-lg font-semibold mb-4">Düşük Stok (≤5)</h2>
          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-muted text-center py-4">Tüm ürünlerde yeterli stok var.</p>
          ) : (
            <div className="space-y-2">
              {lowStockProducts.map((p) => (
                <Link key={p.id} href={`/admin/urunler/${p.id}`} className="flex items-center justify-between text-sm hover:bg-primary/5 rounded-lg p-2">
                  <span>{p.name}</span>
                  <span className={p.stock === 0 ? "text-red-500 font-medium" : "text-accent"}>{p.stock} adet</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Şehir ve ilçe dağılımı */}
      <div className="rounded-2xl border border-primary/10 bg-white/60 p-6">
        <h2 className="font-serif text-lg font-semibold">Siparişlerin Şehir ve İlçe Dağılımı</h2>
        <p className="mb-4 text-xs text-muted">
          Ödenmiş, hazırlanan, kargodaki ve teslim edilmiş siparişler. Şehre özel sayfa yalnızca
          gerçek sipariş ve proje yoğunluğu olan yerler için açılmalıdır.
        </p>
        {cityRows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">Henüz ödenmiş sipariş yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">İl</th>
                  <th className="py-2 pr-4 font-medium">Sipariş</th>
                  <th className="py-2 pr-4 font-medium">Ciro</th>
                  <th className="py-2 font-medium">En çok sipariş gelen ilçeler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {cityRows.map((r) => (
                  <tr key={r.city}>
                    <td className="py-2 pr-4 font-medium">{r.city}</td>
                    <td className="py-2 pr-4">{r.count}</td>
                    <td className="py-2 pr-4">{formatPrice(r.revenue)}</td>
                    <td className="py-2 text-xs text-muted">
                      {r.districts.length ? r.districts.map(([d, n]) => `${d} (${n})`).join(", ") : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sipariş durumu dağılımı */}
      <div className="rounded-2xl border border-primary/10 bg-white/60 p-6">
        <h2 className="font-serif text-lg font-semibold mb-4">Sipariş Durumu Dağılımı</h2>
        <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {statusBreakdown.map((s) => (
            <div key={s.status} className="rounded-xl border border-primary/5 p-3 text-center">
              <div className="text-xs text-muted">{s.status}</div>
              <div className="font-serif text-xl font-bold">{s._count}</div>
              <div className="text-xs text-muted">{formatPrice(s._sum.total ?? 0)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
