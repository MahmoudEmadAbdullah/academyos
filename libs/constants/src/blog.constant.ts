export const BLOG_POST_FILTERS = ['all', 'published', 'scheduled', 'draft', 'trash'] as const;

export type BlogPostFilter = (typeof BLOG_POST_FILTERS)[number];

export const BLOG_BLOCK_TYPES = [
  'paragraph',
  'heading',
  'list',
  'quote',
  'callout',
  'image',
  'video',
  'code',
  'course',
  'cta',
  'faq',
  'divider',
] as const;

export type BlogBlockType = (typeof BLOG_BLOCK_TYPES)[number];

export const BLOG_LIMITS = {
  title: 160,
  slug: 80,
  excerpt: 320,
  blocks: 300,
  blockText: 6000,
  listItems: 60,
  faqItems: 30,
  faqAnswer: 2000,
  caption: 200,
  alt: 200,
  codeLanguage: 30,
  ctaLabel: 60,
  tags: 10,
  tagLabel: 40,
  bodyBytes: 60_000,
  seoTitle: 80,
  seoDescription: 200,
  previousSlugs: 10,
  categoryName: 60,
  categoryDescription: 300,
  categories: 50,
  authorName: 80,
  authorTitle: 80,
  authorBio: 600,
  authorLinks: 5,
  authors: 30,
  posts: 2000,
  bulk: 100,
} as const;

export const BLOG_PAGE_SIZE = 12;
