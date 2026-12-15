import { prisma } from "@/lib/prisma";
import { publishedWhere, processContent, absoluteUrl, escapeHtml, parseTags, SITE_URL } from "@/lib/blog";

export const revalidate = 600;

export async function GET() {
  const posts = await prisma.blogPost.findMany({
    where: publishedWhere(),
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  const items = posts
    .map((p) => {
      const url = `${SITE_URL}/blog/${p.slug}`;
      const html = processContent(p.content, p.title).html.replace(/(src|href)="\//g, `$1="${SITE_URL}/`);
      const img = p.coverImage ? absoluteUrl(p.coverImage) : null;
      return `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${(p.publishedAt ?? p.createdAt).toUTCString()}</pubDate>
      <description>${escapeHtml(p.summary)}</description>
${parseTags(p.tags).map((t) => `      <category>${escapeHtml(t)}</category>`).join("\n")}
${img ? `      <enclosure url="${escapeHtml(img)}" type="image/webp" length="0" />\n      <media:content url="${escapeHtml(img)}" medium="image" />` : ""}
      <content:encoded><![CDATA[${html.replace(/]]>/g, "]]&gt;")}]]></content:encoded>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Çiçek Yapay Blog</title>
    <link>${SITE_URL}/blog</link>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>Yapay ağaç, bitki ve dekorasyon rehberleri</description>
    <language>tr-TR</language>
    <lastBuildDate>${(posts[0]?.updatedAt ?? new Date()).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600, stale-while-revalidate=3600",
    },
  });
}
