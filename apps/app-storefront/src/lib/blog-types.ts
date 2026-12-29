export const BLOG_SLUG = '/blog';
export const blogHref = (slug: string): string => `${BLOG_SLUG}/${encodeURIComponent(slug)}`;
export const blogCategoryHref = (slug: string): string => `${BLOG_SLUG}/category/${encodeURIComponent(slug)}`;
export const blogTagHref = (slug: string): string => `${BLOG_SLUG}/tag/${encodeURIComponent(slug)}`;
export const blogAuthorHref = (slug: string): string => `${BLOG_SLUG}/author/${encodeURIComponent(slug)}`;
export const BLOG_SOURCE_COOKIE = 'academyos_blog';
export const BLOG_SOURCE_MAX_AGE_SEC = 7 * 24 * 60 * 60;

export const BLOG_SAMPLE_SLUG = '_sample';

export interface BlogRef {
  id: string;
  name: string;
  slug: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
  slug: string;
  title: string;
  bio: string;
  avatar: string | null;
  links: { label: string; href: string }[];
}

export interface BlogTag {
  slug: string;
  label: string;
}

export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  category: BlogRef | null;
  author: BlogAuthor | null;
  tags: BlogTag[];
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  featured: boolean;
}

export interface BlogCourseCard {
  id: string;
  title: string;
  slug: string;
  href: string;
  description: string | null;
  cover: string | null;
  access: string;
  lessons: number;
  price: { amountMinor: number; listAmountMinor: number | null; earlyEndsAt: string | null; currency: string; durationDays: number | null } | null;
}

export type BlogBlock =
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'heading'; level: 2 | 3; text: string }
  | { id: string; type: 'list'; ordered?: boolean; items: string[] }
  | { id: string; type: 'quote'; text: string; cite?: string }
  | { id: string; type: 'callout'; tone: 'info' | 'tip' | 'warning'; text: string }
  | { id: string; type: 'image'; url: string | null; alt?: string; caption?: string }
  | { id: string; type: 'video'; provider: 'youtube' | 'vimeo'; videoId: string; caption?: string }
  | { id: string; type: 'code'; language?: string; text: string }
  | { id: string; type: 'course'; course: string; label?: string; courseCard: BlogCourseCard }
  | { id: string; type: 'cta'; title: string; text?: string; label: string; href: string }
  | { id: string; type: 'faq'; faq: { q: string; a: string }[] }
  | { id: string; type: 'divider' };

export interface BlogPost extends BlogPostSummary {
  body: BlogBlock[];
  seo: { title: string | null; description: string | null; image: string | null; noindex: boolean };
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  postsCount: number | null;
}

export type InlinePart = { kind: 'text'; text: string } | { kind: 'bold'; text: string } | { kind: 'italic'; text: string } | { kind: 'link'; text: string; href: string };

const TOKEN = /\[([^\]\n]{1,300})\]\(([^)\s]{1,600})\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;

export function safeLink(href: string): string | null {
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return /^https?:\/\//i.test(href) ? href : null;
}

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ kind: 'text', text: text.slice(last, index) });
    if (match[1] !== undefined) {
      const href = safeLink(match[2]);
      parts.push(href ? { kind: 'link', text: match[1], href } : { kind: 'text', text: match[1] });
    } else if (match[3] !== undefined) parts.push({ kind: 'bold', text: match[3] });
    else if (match[4] !== undefined) parts.push({ kind: 'italic', text: match[4] });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

export const plainInline = (text: string): string => parseInline(text).map((part) => part.text).join('');

export const headingAnchor = (id: string): string => `h-${id.slice(-8).toLowerCase()}`;

export function embedUrl(block: { provider: string; videoId: string }): string | null {
  if (block.provider === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(block.videoId)) return `https://www.youtube-nocookie.com/embed/${block.videoId}`;
  if (block.provider === 'vimeo' && /^\d{6,12}$/.test(block.videoId)) return `https://player.vimeo.com/video/${block.videoId}`;
  return null;
}
