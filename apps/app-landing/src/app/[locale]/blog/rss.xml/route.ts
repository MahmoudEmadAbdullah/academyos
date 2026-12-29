import { SITE_URL } from "@/config/site";
import { routing } from "@/i18n/routing";
import { blogHref, getBlogList } from "@/lib/blog-api";

const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(routing.locales as readonly string[]).includes(locale)) return new Response("Not found", { status: 404 });
  const list = await getBlogList(locale, "", "", "", "", 1);
  const items = (list?.posts ?? [])
    .map((post) => {
      const url = `${SITE_URL}${blogHref(locale, post.slug)}`;
      return `<item><title>${escape(post.title)}</title><link>${escape(url)}</link><guid isPermaLink="true">${escape(url)}</guid><pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>${post.excerpt ? `<description>${escape(post.excerpt)}</description>` : ""}</item>`;
    })
    .join("");
  const title = locale === "en" ? "AcademyOS Blog" : "مدوّنة أكاديمي أو إس";
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escape(title)}</title><link>${escape(`${SITE_URL}/${locale}/blog`)}</link><description>${escape(title)}</description><language>${locale}</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
