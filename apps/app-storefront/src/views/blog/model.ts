import { formatFor, getMessages, type Messages } from '@/lib/i18n';
import {
  BLOG_SLUG,
  blogAuthorHref,
  blogCategoryHref,
  blogHref,
  blogTagHref,
  headingAnchor,
  plainInline,
  type BlogBlock,
  type BlogList,
  type BlogPost,
  type BlogPostSummary,
} from '@/lib/blog';
import { cardPrice } from '@/lib/live-price';

export interface BlogCardModel {
  id: string;
  href: string;
  title: string;
  excerpt: string;
  cover: string | null;
  featured: boolean;
  category: { name: string; href: string } | null;
  author: { name: string; avatar: string | null; href: string } | null;
  date: string;
  dateIso: string;
  readingTime: string;
}

export interface BlogFeedModel {
  m: Messages['blog'];
  heading: { title: string; description: string | null } | null;
  posts: BlogCardModel[];
  categories: { name: string; href: string; active: boolean; count: string | null }[];
  allHref: string;
  allActive: boolean;
  search: { action: string; value: string };
  pagination: { label: string; previous: string | null; next: string | null; pages: { number: string; href: string; current: boolean }[] } | null;
  empty: boolean;
  searching: boolean;
  rssHref: string;
}

export interface TocItem {
  anchor: string;
  text: string;
  level: 2 | 3;
}

export interface ArticleModel {
  m: Messages['blog'];
  post: BlogCardModel & {
    body: (BlogBlock & { anchor?: string; coursePrice?: string | null; courseWas?: string | null; courseMeta?: string | null })[];
    updated: string | null;
    tags: { label: string; href: string }[];
    authorBox: { name: string; title: string; bio: string; avatar: string | null; href: string; links: { label: string; href: string }[] } | null;
  };
  toc: TocItem[];
  related: BlogCardModel[];
  share: { url: string; title: string; links: { key: 'whatsapp' | 'facebook' | 'x' | 'telegram' | 'linkedin'; href: string }[] };
  sample: boolean;
}

export function toCard(post: BlogPostSummary, locale: string): BlogCardModel {
  const m = getMessages(locale).blog;
  const f = formatFor(locale);
  return {
    id: post.id,
    href: blogHref(post.slug),
    title: post.title,
    excerpt: post.excerpt,
    cover: post.cover,
    featured: post.featured,
    category: post.category ? { name: post.category.name, href: blogCategoryHref(post.category.slug) } : null,
    author: post.author ? { name: post.author.name, avatar: post.author.avatar, href: blogAuthorHref(post.author.slug) } : null,
    date: f.date(post.publishedAt),
    dateIso: post.publishedAt,
    readingTime: m.readingTime(f.number(post.readingMinutes)),
  };
}

export interface FeedRequest {
  category?: string;
  tag?: string;
  author?: string;
  search?: string;
  page: number;
}

function pageHref(base: string, page: number, search: string): string {
  const params = new URLSearchParams();
  if (search) params.set('q', search);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function buildFeedModel(list: BlogList, request: FeedRequest, locale: string): BlogFeedModel {
  const m = getMessages(locale).blog;
  const f = formatFor(locale);
  const search = request.search?.trim() ?? '';
  const base = request.category
    ? blogCategoryHref(request.category)
    : request.tag
      ? blogTagHref(request.tag)
      : request.author
        ? blogAuthorHref(request.author)
        : BLOG_SLUG;

  const heading = list.category
    ? { title: list.category.name, description: list.category.description || null }
    : list.tag
      ? { title: m.tagged(list.tag.label), description: null }
      : list.author
        ? { title: m.postsBy(list.author.name), description: list.author.bio || null }
        : search
          ? { title: m.searchResults(search), description: null }
          : null;

  const pages = list.pages;
  const current = Math.min(list.page, pages);
  const numbers = Array.from({ length: pages }, (_, index) => index + 1).filter((page) => page === 1 || page === pages || Math.abs(page - current) <= 2);

  return {
    m,
    heading,
    posts: list.posts.map((post) => toCard(post, locale)),
    categories: list.categories.map((category) => ({
      name: category.name,
      href: blogCategoryHref(category.slug),
      active: request.category === category.slug,
      count: category.postsCount ? f.number(category.postsCount) : null,
    })),
    allHref: BLOG_SLUG,
    allActive: !request.category && !request.tag && !request.author,
    search: { action: BLOG_SLUG, value: search },
    pagination:
      pages > 1
        ? {
            label: m.pageOf(f.number(current), f.number(pages)),
            previous: current > 1 ? pageHref(base, current - 1, search) : null,
            next: current < pages ? pageHref(base, current + 1, search) : null,
            pages: numbers.map((page) => ({ number: f.number(page), href: pageHref(base, page, search), current: page === current })),
          }
        : null,
    empty: list.posts.length === 0,
    searching: Boolean(search),
    rssHref: `${BLOG_SLUG}/rss.xml`,
  };
}

export function buildArticleModel(post: BlogPost, related: BlogPostSummary[], locale: string, origin: string, sample = false): ArticleModel {
  const m = getMessages(locale).blog;
  const f = formatFor(locale);
  const card = toCard(post, locale);
  const url = `${origin}${card.href}`;

  const body = post.body.map((block) => {
    if (block.type === 'heading') return { ...block, anchor: headingAnchor(block.id) };
    if (block.type === 'course') {
      const course = block.courseCard;
      const price = course.price ? cardPrice(course.price as never) : null;
      return {
        ...block,
        coursePrice: course.access === 'free' ? m.free : price && course.price ? f.money(price.amountMinor, course.price.currency) : null,
        courseWas: price?.wasMinor && course.price ? f.money(price.wasMinor, course.price.currency) : null,
        courseMeta: course.lessons ? m.lessons(f.number(course.lessons)) : null,
      };
    }
    return block;
  });

  const toc = post.body
    .filter((block): block is Extract<BlogBlock, { type: 'heading' }> => block.type === 'heading')
    .map((block) => ({ anchor: headingAnchor(block.id), text: plainInline(block.text), level: block.level }));

  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(post.title);
  const updated = post.updatedAt && new Date(post.updatedAt).getTime() - new Date(post.publishedAt).getTime() > 24 * 60 * 60 * 1000 ? m.updatedOn(f.date(post.updatedAt)) : null;

  return {
    m,
    sample,
    post: {
      ...card,
      body,
      updated,
      tags: post.tags.map((tag) => ({ label: tag.label, href: blogTagHref(tag.slug) })),
      authorBox: post.author
        ? { name: post.author.name, title: post.author.title, bio: post.author.bio, avatar: post.author.avatar, href: blogAuthorHref(post.author.slug), links: post.author.links }
        : null,
    },
    toc: toc.length >= 2 ? toc : [],
    related: related.map((item) => toCard(item, locale)),
    share: {
      url,
      title: post.title,
      links: [
        { key: 'whatsapp', href: `https://wa.me/?text=${text}%20${encoded}` },
        { key: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}` },
        { key: 'x', href: `https://x.com/intent/post?url=${encoded}&text=${text}` },
        { key: 'telegram', href: `https://t.me/share/url?url=${encoded}&text=${text}` },
        { key: 'linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}` },
      ],
    },
  };
}

export function samplePost(locale: string): BlogPost {
  const m = getMessages(locale).blog;
  const now = new Date().toISOString();
  return {
    id: 'sample',
    slug: '_sample',
    title: m.sampleTitle,
    excerpt: m.sampleExcerpt,
    cover: null,
    category: null,
    author: null,
    tags: [],
    publishedAt: now,
    updatedAt: now,
    readingMinutes: 3,
    featured: false,
    seo: { title: null, description: null, image: null, noindex: true },
    body: [
      { id: 'blk_SAMPLE0000000000000000000A', type: 'paragraph', text: m.sampleParagraph },
      { id: 'blk_SAMPLE0000000000000000000B', type: 'heading', level: 2, text: m.sampleHeading },
      { id: 'blk_SAMPLE0000000000000000000C', type: 'list', items: m.sampleList },
      { id: 'blk_SAMPLE0000000000000000000D', type: 'quote', text: m.sampleQuote },
      { id: 'blk_SAMPLE0000000000000000000E', type: 'heading', level: 2, text: m.sampleHeading },
      { id: 'blk_SAMPLE0000000000000000000F', type: 'callout', tone: 'tip', text: m.sampleCallout },
      { id: 'blk_SAMPLE0000000000000000000G', type: 'paragraph', text: m.sampleParagraph },
    ],
  };
}

export interface ResolvedBlogPost {
  id: string;
  title: string;
  href: string;
  excerpt: string;
  cover: string | null;
  category: { name: string; href: string } | null;
  author: { name: string; avatar: string | null } | null;
  publishedAt: string;
  readingMinutes: number;
}

export function resolvedToCard(post: ResolvedBlogPost, locale: string): BlogCardModel {
  const m = getMessages(locale).blog;
  const f = formatFor(locale);
  return {
    id: post.id,
    href: post.href,
    title: post.title,
    excerpt: post.excerpt,
    cover: post.cover,
    featured: false,
    category: post.category,
    author: post.author ? { ...post.author, href: '' } : null,
    date: f.date(post.publishedAt),
    dateIso: post.publishedAt,
    readingTime: m.readingTime(f.number(post.readingMinutes)),
  };
}
