import type { BlogBlock } from './blog-body.util';
import { blogExcerpt } from './blog-body.util';

export interface BlogTranslationRow {
  path: string;
  label: string;
  value: string;
  multiline: boolean;
}

interface Translatable {
  title: string;
  excerpt?: string;
  seo?: { title?: string | null; description?: string | null };
  body?: BlogBlock[];
}

export function blogTranslationView(post: Translatable): Record<string, any> {
  const body: Record<string, Record<string, unknown>> = {};
  for (const block of post.body ?? []) {
    const view: Record<string, unknown> = {};
    for (const key of ['text', 'cite', 'caption', 'alt', 'title', 'label'] as const) {
      if (block.type === 'code') continue;
      const value = block[key];
      if (typeof value === 'string' && value.trim()) view[key] = value;
    }
    if (block.type === 'list' && block.items?.length) view.items = block.items.join('\n');
    if (block.type === 'faq' && block.faq?.length) view.faq = Object.fromEntries(block.faq.map((item, index) => [String(index), { q: item.q, a: item.a }]));
    if (Object.keys(view).length) body[block.id] = view;
  }
  return {
    title: post.title,
    ...(post.excerpt?.trim() ? { excerpt: post.excerpt } : {}),
    seo: { ...(post.seo?.title ? { title: post.seo.title } : {}), ...(post.seo?.description ? { description: post.seo.description } : {}) },
    body,
  };
}

const LONG = new Set(['text', 'items', 'a', 'excerpt', 'description']);

export function blogTranslationRows(post: Translatable): BlogTranslationRow[] {
  const rows: BlogTranslationRow[] = [];
  const walk = (value: unknown, path: string, label: string) => {
    if (typeof value === 'string') {
      if (value.trim()) rows.push({ path, label, value, multiline: LONG.has(path.split('.').pop() ?? '') });
      return;
    }
    if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) walk(item, path ? `${path}.${key}` : key, label || key);
  };
  const view = blogTranslationView(post);
  walk(view.title, 'title', 'title');
  if (view.excerpt) walk(view.excerpt, 'excerpt', 'excerpt');
  if (view.seo.title) walk(view.seo.title, 'seo.title', 'seo.title');
  if (view.seo.description) walk(view.seo.description, 'seo.description', 'seo.description');
  const types = new Map((post.body ?? []).map((block) => [block.id, block.type]));
  for (const [id, fields] of Object.entries(view.body as Record<string, unknown>)) walk(fields, `body.${id}`, types.get(id) ?? 'block');
  return rows;
}

export function foldBlogTranslation<T extends Translatable>(post: T, view: Record<string, any>): T {
  const body = (post.body ?? []).map((block) => {
    const fields = view.body?.[block.id] as Record<string, any> | undefined;
    if (!fields) return block;
    const next: BlogBlock = { ...block };
    for (const key of ['text', 'cite', 'caption', 'alt', 'title', 'label'] as const) if (typeof fields[key] === 'string') next[key] = fields[key];
    if (typeof fields.items === 'string' && block.items) {
      const items = fields.items.split('\n').map((item: string) => item.trim()).filter(Boolean);
      if (items.length === block.items.length) next.items = items;
    }
    if (fields.faq && block.faq) next.faq = block.faq.map((item, index) => ({ q: fields.faq[index]?.q ?? item.q, a: fields.faq[index]?.a ?? item.a }));
    return next;
  });
  const excerpt = post.excerpt?.trim() ? (view.excerpt ?? post.excerpt) : post.body ? blogExcerpt(body) : post.excerpt;
  return {
    ...post,
    title: view.title ?? post.title,
    excerpt,
    seo: { ...(post.seo ?? {}), title: view.seo?.title ?? post.seo?.title ?? null, description: view.seo?.description ?? post.seo?.description ?? null },
    body,
  };
}

export function blogTranslationPaths(view: Record<string, any>): string[] {
  const paths: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') paths.push(path);
    else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) walk(item, path ? `${path}.${key}` : key);
  };
  walk(view, '');
  return paths;
}
