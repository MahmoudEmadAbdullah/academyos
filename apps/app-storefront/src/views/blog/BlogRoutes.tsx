import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { PreviewExpired } from '@/components/PreviewExpired';
import { ThemePage } from '@/components/ThemePage';
import { BLOG_SAMPLE_SLUG, blogHref, getBlogList, getBlogPost, plainInline, type BlogPost } from '@/lib/blog';
import { requestOrigin } from '@/lib/host';
import { getI18n } from '@/lib/i18n/current';
import { languageAlternates } from '@/lib/i18n/metadata';
import { PreviewExpiredError, getTemplate, type PageRequest } from '@/lib/page-data';
import { readStudent } from '@/lib/student-session';
import type { RenderedPage } from '@/types/platform';
import { buildArticleModel, buildFeedModel, samplePost, type FeedRequest } from './model';

export interface BlogSearchParams extends PageRequest {
  page?: string;
  q?: string;
}

const request = ({ preview, platform }: BlogSearchParams): PageRequest => ({ preview, platform });
const pageNumber = (value?: string) => Math.max(1, Math.min(Number.parseInt(value ?? '1', 10) || 1, 500));

function pageSize(rendered: RenderedPage): number {
  const section = rendered.page.sections.find((item) => item.widget === 'blog-feed');
  const value = Number((section?.settings as { pageSize?: unknown } | undefined)?.pageSize);
  return Number.isFinite(value) && value > 0 ? Math.min(Math.round(value), 48) : 12;
}

async function loadTemplate(key: 'blog' | 'article', params: BlogSearchParams) {
  try {
    return await getTemplate(key, request(params));
  } catch (error) {
    if (error instanceof PreviewExpiredError) return null;
    throw error;
  }
}

export async function BlogFeedRoute({ filter, params }: { filter: Omit<FeedRequest, 'page' | 'search'>; params: BlogSearchParams }) {
  const [rendered, student, { locale }] = await Promise.all([loadTemplate('blog', params), readStudent(), getI18n()]);
  if (!rendered) return <PreviewExpired />;

  const search = (params.q ?? '').slice(0, 120);
  const feedRequest: FeedRequest = { ...filter, search, page: pageNumber(params.page) };
  const list = await getBlogList(filter.category ?? '', filter.tag ?? '', filter.author ?? '', search, feedRequest.page, pageSize(rendered));
  if (!list || (list.notFound && (filter.category || filter.tag || filter.author))) notFound();

  return <ThemePage rendered={rendered} student={student} preview={Boolean(params.preview)} context={{ blogFeed: buildFeedModel(list, feedRequest, locale) }} />;
}

export async function blogFeedMetadata(filter: Omit<FeedRequest, 'page' | 'search'>, path: string, params: BlogSearchParams): Promise<Metadata> {
  const [{ m, locale }, rendered] = await Promise.all([getI18n(), loadTemplate('blog', params).catch(() => null)]);
  const list = await getBlogList(filter.category ?? '', filter.tag ?? '', filter.author ?? '', '', 1, 1);
  const name = rendered?.platform.name ?? '';
  const model = list ? buildFeedModel(list, { ...filter, page: 1 }, locale) : null;
  const title = list?.category?.seoTitle || model?.heading?.title || m.blog.title;
  return {
    title: name ? `${title} | ${name}` : title,
    description: list?.category?.seoDescription || model?.heading?.description || undefined,
    alternates: await languageAlternates(path),
    robots: params.preview || filter.tag || params.q ? { index: false, follow: true } : undefined,
  };
}

export async function ArticleRoute({ slug, params }: { slug: string; params: BlogSearchParams }) {
  const [rendered, student, { locale }, origin] = await Promise.all([loadTemplate('article', params), readStudent(), getI18n(), requestOrigin()]);
  if (!rendered) return <PreviewExpired />;

  const sample = slug === BLOG_SAMPLE_SLUG && Boolean(params.preview);
  const result = sample ? { post: samplePost(locale), related: [] } : await getBlogPost(slug);
  if (!result) notFound();
  if ('redirect' in result) permanentRedirect(blogHref(result.redirect));

  const article = buildArticleModel(result.post, result.related, locale, origin, sample);
  return (
    <ThemePage
      rendered={rendered}
      student={student}
      preview={Boolean(params.preview)}
      context={{ article }}
      extra={sample ? null : <ArticleJsonLd post={result.post} url={`${origin}${blogHref(result.post.slug)}`} />}
    />
  );
}

export async function articleMetadata(slug: string, params: BlogSearchParams): Promise<Metadata> {
  const [result, origin, rendered] = await Promise.all([getBlogPost(slug), requestOrigin(), loadTemplate('article', params).catch(() => null)]);
  if (!result || 'redirect' in result) return { robots: { index: false } };
  const { post } = result;
  const title = post.seo.title || post.title;
  const description = post.seo.description || post.excerpt || undefined;
  const image = post.seo.image || post.cover;
  return {
    title: rendered ? `${title} | ${rendered.platform.name}` : title,
    description,
    metadataBase: new URL(origin),
    alternates: await languageAlternates(blogHref(post.slug)),
    robots: params.preview || post.seo.noindex ? { index: false, follow: !post.seo.noindex } : undefined,
    openGraph: {
      type: 'article',
      title,
      description,
      siteName: rendered?.platform.name,
      images: image ? [image] : undefined,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: post.author ? [post.author.name] : undefined,
      tags: post.tags.map((tag) => tag.label),
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, images: image ? [image] : undefined },
  };
}

function ArticleJsonLd({ post, url }: { post: BlogPost; url: string }) {
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.seo.description || post.excerpt,
      image: post.seo.image || post.cover || undefined,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      author: post.author ? { '@type': 'Person', name: post.author.name } : undefined,
      mainEntityOfPage: url,
      keywords: post.tags.map((tag) => tag.label).join(', ') || undefined,
    },
  ];
  const faq = post.body.flatMap((block) => (block.type === 'faq' ? block.faq : []));
  if (faq.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: plainInline(item.a) } })),
    });
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
