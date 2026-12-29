import { BlogBlockType } from '@academyos/constants';

export const BLOG_SITE_SPACE = 'site';
export const blogSpaceOfPlatform = (platformId: string): string => `platform:${platformId}`;
export const BLOG_SPACE_PATTERN = /^(site|platform:[0-9a-f]{24})$/;
export const isSiteSpace = (space: string): boolean => space === BLOG_SITE_SPACE;

export const BLOG_PLATFORM_ONLY_BLOCKS: readonly BlogBlockType[] = ['course'];

export const BLOG_CALLOUT_TONES = ['info', 'tip', 'warning'] as const;
export const BLOG_VIDEO_PROVIDERS = ['youtube', 'vimeo'] as const;
export const BLOG_HEADING_LEVELS = [2, 3] as const;

export const BLOG_TRASH_DAYS = 30;
export const BLOG_PAGE_SIZE_MAX = 48;
export const BLOG_RELATED_MAX = 6;
export const BLOG_RSS_SIZE = 20;
export const BLOG_WORDS_PER_MINUTE = 180;

export const BLOG_PATHS = {
  index: '/blog',
  post: (slug: string) => `/blog/${slug}`,
  category: (slug: string) => `/blog/category/${slug}`,
  tag: (slug: string) => `/blog/tag/${slug}`,
  author: (slug: string) => `/blog/author/${slug}`,
  rss: '/blog/rss.xml',
};

export const BLOG_FEED_TEMPLATE_KEY = 'blog';
export const BLOG_ARTICLE_TEMPLATE_KEY = 'article';
export const BLOG_TEMPLATE_KEYS = [BLOG_FEED_TEMPLATE_KEY, BLOG_ARTICLE_TEMPLATE_KEY] as const;
export type BlogTemplateKey = (typeof BLOG_TEMPLATE_KEYS)[number];

export const BLOG_SCHEDULED_SWEEP_LOOKBACK_MS = 24 * 60 * 60 * 1000;

export const SITE_BLOG_CACHE_TAG = 'site:blog';
