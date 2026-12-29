import { blogSpaceOfPlatform } from 'src/shared/constants';
import { postState } from 'src/domains/blog/blog/utils/blog-post.util';
import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

const BLOCK_TYPES = ['paragraph', 'heading', 'list', 'quote', 'callout', 'faq'] as const;

export const listBlogPostsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_BLOG_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listBlogPosts',
      description:
        'مقالات المدوّنة: كل مقالة بعنوانها وحالتها (منشورة · مجدولة · مسوّدة) وقسمها وعدد مشاهداتها وتاريخ نشرها. استخدمها لـ«مقالات المدوّنة»، «أكتر مقالة اتقرت»، «عندي مسوّدات إيه»، وقبل ما تكتب مقالة جديدة عشان ماتكرّرش موضوع موجود.',
      parameters: {
        type: 'object',
        properties: {
          state: { type: 'string', enum: ['all', 'published', 'scheduled', 'draft'], description: 'الافتراضي all' },
          search: { type: 'string', description: 'كلمات من العنوان أو المتن — اختياري' },
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const filter = ['published', 'scheduled', 'draft'].includes(String(args.state)) ? (String(args.state) as 'published' | 'scheduled' | 'draft') : 'all';
      const result = await ctx.services.findBlogPosts.execute(blogSpaceOfPlatform(ctx.platformId), { filter, search: text(args.search) ?? null, limit: 25 });
      return {
        posts: result.rows.map((row) => ({
          id: id(row._id),
          title: row.title,
          state: postState(row.publishedAt),
          category: (row.category as { name?: string } | null)?.name ?? null,
          views: row.views ?? 0,
          publishedAt: row.publishedAt ?? null,
          hasUnpublishedChanges: Boolean(row.draft),
        })),
        counts: result.counts,
      };
    } catch (error) {
      return toolFailure('list_blog_posts_failed', error);
    }
  },
};

export const draftBlogPostTool: ToolDefinition = {
  write: true,
  page: (result) => (result?.post?.id ? `/blog/${result.post.id}` : '/blog'),
  requiredActions: [PlatformAction.PLATFORM_BLOG_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'draftBlogPost',
      description:
        'اكتب مقالة مدوّنة واحفظها مسوّدة (مابتتنشرش): عنوان وملخّص ومتن بلوكات (paragraph · heading level 2|3 · list · quote · callout · faq) ووسوم. النصّ بالفصحى المبسّطة، وفيه **عريض** و[روابط](https://…) لو لازم. استخدمها لـ«اكتبلي مقالة عن…»، «مسوّدة مقالة». بعد الحفظ قول للمستخدم يراجعها وينشرها من المدوّنة. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'عنوان المقالة' },
          excerpt: { type: 'string', description: 'ملخّص سطر أو اتنين' },
          blocks: {
            type: 'array',
            description: 'المتن بالترتيب',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: [...BLOCK_TYPES] },
                text: { type: 'string', description: 'paragraph · heading · quote · callout' },
                level: { type: 'integer', enum: [2, 3], description: 'heading بس' },
                items: { type: 'array', items: { type: 'string' }, description: 'list بس' },
                faq: { type: 'array', items: { type: 'object', properties: { q: { type: 'string' }, a: { type: 'string' } }, required: ['q', 'a'] }, description: 'faq بس' },
              },
              required: ['type'],
            },
          },
          tags: { type: 'array', items: { type: 'string' }, description: 'وسوم قصيرة — اختياري' },
        },
        required: ['title', 'blocks'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const title = text(args.title);
    if (!title) return toolError('invalid_post', 'عنوان المقالة مطلوب');
    if (!Array.isArray(args.blocks) || !args.blocks.length) return toolError('invalid_post', 'متن المقالة مطلوب');
    try {
      const post = await ctx.services.createBlogPost.execute(blogSpaceOfPlatform(ctx.platformId), ctx.userId, {
        title,
        excerpt: text(args.excerpt) ?? null,
        body: args.blocks,
        tags: Array.isArray(args.tags) ? args.tags.map(text).filter((tag): tag is string => Boolean(tag)) : [],
      });
      if (!post.body.length) return toolError('empty_post', 'المتن فاضي بعد التنضيف — مفيش بلوك صالح');
      return { created: true, post: { id: id(post._id), title: post.title, blocks: post.body.length, state: 'draft' } };
    } catch (error) {
      return toolFailure('draft_blog_post_failed', error);
    }
  },
};
