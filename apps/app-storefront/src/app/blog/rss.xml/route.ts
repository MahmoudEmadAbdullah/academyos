import { blogHref, getBlogFeed } from '@/lib/blog';
import { requestOrigin } from '@/lib/host';
import { getI18n } from '@/lib/i18n/current';
import { getPage } from '@/lib/page-data';

const BLOG_RSS_SIZE_LIMIT = 20;

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export async function GET() {
  try {
    const [posts, origin, { m, locale }, rendered] = await Promise.all([getBlogFeed(), requestOrigin(), getI18n(), getPage('/')]);
    const items = posts
      .slice(0, BLOG_RSS_SIZE_LIMIT)
      .map((post) => {
        const url = `${origin}${blogHref(post.slug)}`;
        return `<item><title>${escape(post.title)}</title><link>${escape(url)}</link><guid isPermaLink="true">${escape(url)}</guid><pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>${post.excerpt ? `<description>${escape(post.excerpt)}</description>` : ''}${post.category ? `<category>${escape(post.category.name)}</category>` : ''}</item>`;
      })
      .join('');
    const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escape(`${m.blog.title} | ${rendered.platform.name}`)}</title><link>${escape(`${origin}/blog`)}</link><description>${escape(m.blog.title)}</description><language>${locale}</language>${items}</channel></rss>`;
    return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
