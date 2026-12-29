import { ulid } from 'ulid';
import { BLOG_CALLOUT_TONES, BLOG_HEADING_LEVELS, BLOG_PLATFORM_ONLY_BLOCKS, BLOG_VIDEO_PROVIDERS, BLOG_WORDS_PER_MINUTE, SCID_LEGACY_NAMESPACES, SCID_NAMESPACE } from 'src/shared/constants';
import { BLOG_BLOCK_TYPES, BLOG_LIMITS, BlogBlockType } from '@academyos/constants';

export interface BlogBlock {
  id: string;
  type: BlogBlockType;
  text?: string;
  level?: number;
  items?: string[];
  ordered?: boolean;
  cite?: string;
  tone?: string;
  src?: string;
  alt?: string;
  caption?: string;
  provider?: string;
  videoId?: string;
  language?: string;
  course?: string;
  label?: string;
  title?: string;
  href?: string;
  faq?: { q: string; a: string }[];
}

const BLOCK_ID = /^blk_[0-9A-Z]{26}$/;
const MEDIA_REF = new RegExp(`^media://scid://(?:${[SCID_NAMESPACE, ...SCID_LEGACY_NAMESPACES].join('|')})/Media/[0-9A-HJKMNP-TV-Z]{26}$`);
const SITE_REF = /^site:\/\/public\/site\/blog\/[A-Za-z0-9_.-]{4,120}$/;

export function normalizeImageRef(value: unknown, site: boolean): string | null {
  if (typeof value !== 'string') return null;
  const ref = value.trim();
  return (site ? SITE_REF : MEDIA_REF).test(ref) ? ref : null;
}
const OBJECT_ID = /^[0-9a-f]{24}$/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;
const LANGUAGE = /^[a-z0-9+#.-]{1,30}$/;
const INLINE_LINK = /\[([^\]\n]{1,300})\]\(([^)\s]{1,600})\)/g;

export function safeHref(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const href = value.trim();
  if (!href || href.length > 600) return null;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  try {
    const url = new URL(href);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

const clean = (value: unknown, max: number): string =>
  typeof value === 'string'
    ? value
        .replace(/\r\n/g, '\n')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .trim()
        .replace(/\n{3,}/g, '\n\n')
        .slice(0, max)
    : '';

const line = (value: unknown, max: number): string => clean(value, max).replace(/\s*\n\s*/g, ' ');

export function cleanInline(value: unknown, max: number = BLOG_LIMITS.blockText): string {
  return clean(value, max).replace(INLINE_LINK, (whole, label: string, href: string) =>
    safeHref(href) ? `[${label}](${safeHref(href)})` : label,
  );
}

export function inlinePlain(value: string): string {
  return value
    .replace(INLINE_LINK, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface NormalizeBodyOptions {
  site: boolean;
}

export function normalizeBlogBody(input: unknown, options: NormalizeBodyOptions): BlogBlock[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: BlogBlock[] = [];

  for (const raw of input.slice(0, BLOG_LIMITS.blocks)) {
    if (!raw || typeof raw !== 'object') continue;
    const value = raw as Record<string, unknown>;
    const type = value.type as BlogBlockType;
    if (!(BLOG_BLOCK_TYPES as readonly string[]).includes(type)) continue;
    if (options.site && BLOG_PLATFORM_ONLY_BLOCKS.includes(type)) continue;

    const block = normalizeBlock(type, value, options.site);
    if (!block) continue;

    const keep = typeof value.id === 'string' && BLOCK_ID.test(value.id) && !seen.has(value.id);
    const id = keep ? (value.id as string) : `blk_${ulid()}`;
    seen.add(id);
    out.push({ id, ...block } as BlogBlock);
  }
  return out;
}

function normalizeBlock(type: BlogBlockType, value: Record<string, unknown>, site: boolean): Omit<BlogBlock, 'id'> | null {
  const L = BLOG_LIMITS;
  switch (type) {
    case 'paragraph': {
      const text = cleanInline(value.text);
      return text ? { type, text } : null;
    }
    case 'heading': {
      const text = line(value.text, L.title);
      const level = (BLOG_HEADING_LEVELS as readonly number[]).includes(Number(value.level)) ? Number(value.level) : 2;
      return text ? { type, text, level } : null;
    }
    case 'list': {
      const items = (Array.isArray(value.items) ? value.items : [])
        .slice(0, L.listItems)
        .map((item) => cleanInline(item, L.blockText).replace(/\s*\n\s*/g, ' '))
        .filter(Boolean);
      return items.length ? { type, items, ordered: value.ordered === true } : null;
    }
    case 'quote': {
      const text = cleanInline(value.text);
      const cite = line(value.cite, L.caption);
      return text ? { type, text, ...(cite ? { cite } : {}) } : null;
    }
    case 'callout': {
      const text = cleanInline(value.text);
      const tone = (BLOG_CALLOUT_TONES as readonly string[]).includes(value.tone as string) ? (value.tone as string) : 'info';
      return text ? { type, text, tone } : null;
    }
    case 'image': {
      const src = normalizeImageRef(value.src, site);
      if (!src) return null;
      const caption = line(value.caption, L.caption);
      return { type, src, alt: line(value.alt, L.alt), ...(caption ? { caption } : {}) };
    }
    case 'video': {
      const provider = (BLOG_VIDEO_PROVIDERS as readonly string[]).includes(value.provider as string) ? (value.provider as string) : null;
      const videoId = videoIdOf(provider, value.videoId);
      if (!provider || !videoId) return null;
      const caption = line(value.caption, L.caption);
      return { type, provider, videoId, ...(caption ? { caption } : {}) };
    }
    case 'code': {
      const text = typeof value.text === 'string' ? value.text.replace(/\r\n/g, '\n').replace(/^\n+|\s+$/g, '').slice(0, L.blockText) : '';
      const language = typeof value.language === 'string' && LANGUAGE.test(value.language.trim().toLowerCase()) ? value.language.trim().toLowerCase() : '';
      return text ? { type, text, ...(language ? { language } : {}) } : null;
    }
    case 'course': {
      const course = typeof value.course === 'string' && OBJECT_ID.test(value.course) ? value.course : null;
      const label = line(value.label, L.ctaLabel);
      return course ? { type, course, ...(label ? { label } : {}) } : null;
    }
    case 'cta': {
      const title = line(value.title, L.title);
      const href = safeHref(value.href);
      const label = line(value.label, L.ctaLabel);
      if (!title || !href || !label) return null;
      const text = cleanInline(value.text, L.excerpt);
      return { type, title, href, label, ...(text ? { text } : {}) };
    }
    case 'faq': {
      const faq = (Array.isArray(value.faq) ? value.faq : [])
        .slice(0, L.faqItems)
        .map((item) => {
          const row = (item ?? {}) as Record<string, unknown>;
          return { q: line(row.q, L.title), a: cleanInline(row.a, L.faqAnswer) };
        })
        .filter((item) => item.q && item.a);
      return faq.length ? { type, faq } : null;
    }
    case 'divider':
      return { type };
  }
}

export function videoIdOf(provider: string | null, value: unknown): string | null {
  if (!provider || typeof value !== 'string') return null;
  const raw = value.trim();
  if (provider === 'youtube') {
    if (YOUTUBE_ID.test(raw)) return raw;
    const match = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
    return match ? match[1] : null;
  }
  if (provider === 'vimeo') {
    if (VIMEO_ID.test(raw)) return raw;
    const match = raw.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
    return match ? match[1] : null;
  }
  return null;
}

export function bodyTexts(body: BlogBlock[]): string[] {
  return body.flatMap((block) => {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
      case 'quote':
      case 'callout':
        return [inlinePlain(block.text ?? '')];
      case 'list':
        return (block.items ?? []).map(inlinePlain);
      case 'faq':
        return (block.faq ?? []).flatMap((item) => [item.q, inlinePlain(item.a)]);
      case 'cta':
        return [block.title ?? '', inlinePlain(block.text ?? '')];
      default:
        return [];
    }
  });
}

export function blogExcerpt(body: BlogBlock[], max: number = BLOG_LIMITS.excerpt - 20): string {
  const text = body
    .filter((block) => block.type === 'paragraph' || block.type === 'quote' || block.type === 'callout')
    .map((block) => inlinePlain(block.text ?? ''))
    .join(' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

export function readingMinutes(body: BlogBlock[]): number {
  const words = (text: string) => (text.match(/\S+/g) ?? []).length;
  const prose = bodyTexts(body).reduce((sum, text) => sum + words(text), 0);
  const code = body.filter((block) => block.type === 'code').reduce((sum, block) => sum + words(block.text ?? ''), 0);
  const media = body.filter((block) => block.type === 'image' || block.type === 'video').length;
  const minutes = (prose + code * 2) / BLOG_WORDS_PER_MINUTE + media * 0.15;
  return Math.max(1, Math.round(minutes));
}

export function blogSearchTerms(...parts: string[]): string {
  const words = parts
    .join(' ')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1);
  return [...new Set(words)].join(' ').slice(0, 20_000);
}

export const bodyBytes = (body: BlogBlock[]): number => Buffer.byteLength(JSON.stringify(body), 'utf8');
