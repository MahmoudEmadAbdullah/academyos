import { Injectable } from '@nestjs/common';
import { FindMediaByIdsService } from 'src/domains/media/media/services';
import type { BlogBlock } from 'src/domains/blog/blog/utils/blog-body.util';
import { postState } from 'src/domains/blog/blog/utils/blog-post.util';
import type { StorePost, StorePostSummary } from 'src/domains/blog/blog/utils/blog-present.util';
import { cdnPublicUrl } from 'src/shared/utils/cdn.util';
import type {
  BlogAuthorModel,
  BlogCategoryModel,
  BlogPostContentModel,
  BlogPostDetailModel,
  BlogPostRowModel,
  BlogRefModel,
  StoreBlogPostModel,
  StoreBlogPostSummaryModel,
} from '../models/blog.models';

const MEDIA = 'media://';
const SITE = 'site://';

type Images = Map<string, string | null>;
type Lean = Record<string, any>;

const ref = (value: unknown): BlogRefModel | null =>
  value && typeof value === 'object' && 'name' in (value as object)
    ? { id: String((value as Lean)._id), name: (value as Lean).name, slug: (value as Lean).slug ?? '' }
    : null;

const idOf = (value: unknown): string | null => (value ? String(typeof value === 'object' && '_id' in (value as object) ? (value as Lean)._id : value) : null);

@Injectable()
export class BlogPresenterService {
  constructor(private readonly findMediaByIdsService: FindMediaByIdsService) {}

  async images(...values: unknown[]): Promise<Images> {
    const refs = new Set<string>();
    const walk = (value: unknown) => {
      if (typeof value === 'string') {
        if (value.startsWith(MEDIA) || value.startsWith(SITE)) refs.add(value);
      } else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object' && !(value instanceof Date) && !('_bsontype' in (value as object))) Object.values(value).forEach(walk);
    };
    values.forEach(walk);

    const map: Images = new Map();
    const media = [...refs].filter((item) => item.startsWith(MEDIA)).map((item) => item.slice(MEDIA.length));
    if (media.length) {
      const rows = await this.findMediaByIdsService.execute(media);
      const urls = new Map(rows.map((row) => [row.scid, (row as unknown as { fileUrl?: string }).fileUrl ?? null]));
      for (const id of media) map.set(`${MEDIA}${id}`, urls.get(id) ?? null);
    }
    for (const item of refs) if (item.startsWith(SITE)) map.set(item, cdnPublicUrl(item.slice(SITE.length)));
    return map;
  }

  url(images: Images, value: string | null | undefined): string | null {
    return value ? (images.get(value) ?? null) : null;
  }

  body(images: Images, body: BlogBlock[] | undefined): Lean[] {
    return (body ?? []).map((block) => (block.type === 'image' ? { ...block, url: this.url(images, block.src) } : { ...block }));
  }

  content(images: Images, source: Lean, savedAt: Date | null = null): BlogPostContentModel {
    return {
      title: source.title ?? '',
      excerpt: source.excerpt ?? '',
      cover: source.cover ?? null,
      coverUrl: this.url(images, source.cover),
      body: this.body(images, source.body),
      categoryId: idOf(source.category),
      authorId: idOf(source.author),
      tags: (source.tags ?? []).map((tag: Lean) => ({ slug: tag.slug, label: tag.label })),
      seo: {
        title: source.seo?.title ?? null,
        description: source.seo?.description ?? null,
        image: source.seo?.image ?? null,
        imageUrl: this.url(images, source.seo?.image),
        noindex: source.seo?.noindex === true,
      },
      savedAt,
    };
  }

  detail(images: Images, post: Lean): BlogPostDetailModel {
    return {
      id: String(post._id),
      slug: post.slug,
      previousSlugs: post.previousSlugs ?? [],
      state: postState(post.publishedAt),
      publishedAt: post.publishedAt ?? null,
      firstPublishedAt: post.firstPublishedAt ?? null,
      contentUpdatedAt: post.contentUpdatedAt ?? null,
      featured: post.featured === true,
      views: post.views ?? 0,
      readingMinutes: post.readingMinutes ?? 1,
      revision: post.revision ?? 0,
      locale: post.locale ?? null,
      translationOf: post.translationOf ? String(post.translationOf) : null,
      category: ref(post.category),
      author: ref(post.author),
      content: this.content(images, post),
      draft: post.draft ? this.content(images, post.draft, post.draft.savedAt ?? null) : null,
      updatedBy: (post.updatedBy as Lean | null)?.name ?? null,
      updatedAt: post.updatedAt,
      deletedAt: post.deleted ? (post.deletedAt ?? null) : null,
    };
  }

  row(images: Images, post: Lean): BlogPostRowModel {
    return {
      id: String(post._id),
      title: post.draft?.title || post.title,
      slug: post.slug,
      state: postState(post.publishedAt),
      publishedAt: post.publishedAt ?? null,
      updatedAt: post.updatedAt,
      featured: post.featured === true,
      hasDraft: Boolean(post.draft),
      views: post.views ?? 0,
      readingMinutes: post.readingMinutes ?? 1,
      coverUrl: this.url(images, post.draft?.cover ?? post.cover),
      category: ref(post.category),
      author: ref(post.author),
      locale: post.locale ?? null,
      deletedAt: post.deleted ? (post.deletedAt ?? null) : null,
    };
  }

  category(images: Images, row: Lean): BlogCategoryModel {
    return {
      id: String(row._id),
      name: row.name,
      slug: row.slug,
      description: row.description ?? '',
      cover: row.cover ?? null,
      coverUrl: this.url(images, row.cover),
      hidden: row.hidden === true,
      order: row.order ?? 0,
      postsCount: row.postsCount ?? 0,
      locale: row.locale ?? null,
      seoTitle: row.seo?.title ?? null,
      seoDescription: row.seo?.description ?? null,
    };
  }

  author(images: Images, row: Lean): BlogAuthorModel {
    return {
      id: String(row._id),
      name: row.name,
      slug: row.slug,
      title: row.title ?? '',
      bio: row.bio ?? '',
      avatar: row.avatar ?? null,
      avatarUrl: this.url(images, row.avatar),
      links: row.links ?? [],
      postsCount: row.postsCount ?? 0,
    };
  }

  storeSummary(images: Images, post: StorePostSummary): StoreBlogPostSummaryModel {
    return {
      ...post,
      cover: this.url(images, post.cover),
      author: post.author ? { ...post.author, avatar: this.url(images, post.author.avatar) } : null,
    };
  }

  storePost(images: Images, post: StorePost, courseCards: Map<string, unknown> = new Map()): StoreBlogPostModel {
    const body = (post.body ?? [])
      .map((block): Lean | null => {
        if (block.type === 'image') return { ...block, src: undefined, url: this.url(images, block.src) };
        if (block.type === 'course') {
          const card = block.course ? courseCards.get(block.course) : null;
          return card ? { ...block, courseCard: card } : null;
        }
        return { ...block };
      })
      .filter((block): block is Lean => Boolean(block && (block.type !== 'image' || block.url)));
    return {
      ...this.storeSummary(images, post),
      body,
      seo: {
        title: post.seo.title,
        description: post.seo.description,
        image: this.url(images, post.seo.image) ?? this.url(images, post.cover),
        noindex: post.seo.noindex,
      },
    };
  }
}
