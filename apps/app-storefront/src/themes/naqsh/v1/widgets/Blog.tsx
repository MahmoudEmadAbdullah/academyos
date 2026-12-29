import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import type { WidgetProps } from '@/types/theme';
import { ArticleBeacon, ArticleShareBar, ArticleTags, ArticleToc, BlogBody, BlogCategoryNav, BlogPagination, BlogSearchForm } from '@/views/blog/BlogParts';
import { resolvedToCard, type BlogCardModel, type ResolvedBlogPost } from '@/views/blog/model';
import { Portal, hashOf } from './_art';
import { Action, Heading, Section, cx } from './_shared';

const initial = (name: string) => name.trim().charAt(0) || '·';



interface BlogPostsSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  layout?: 'grid' | 'list';
  showExcerpt?: boolean;
  showMeta?: boolean;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

interface BlogFeedSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  layout?: 'grid' | 'list' | 'magazine';
  showCategories?: boolean;
  showSearch?: boolean;
  showExcerpt?: boolean;
  showMeta?: boolean;
  emptyText?: string;
}

interface ArticleSettings {
  width?: 'narrow' | 'wide';
  showCover?: boolean;
  showMeta?: boolean;
  showToc?: boolean;
  showShare?: boolean;
  showTags?: boolean;
  showAuthorBox?: boolean;
  showRelated?: boolean;
  relatedTitle?: string;
}

function PostCard({ post, excerpt = true, meta = true, size = 'md' }: { post: BlogCardModel; excerpt?: boolean; meta?: boolean; size?: 'md' | 'lg' | 'row' }) {
  return (
    <article className={cx('nqs-post', `nqs-post--${size}`)}>
      <SmartLink href={post.href} className="nqs-post__cover" tabIndex={-1} aria-hidden="true">
        <SafeImage
          src={post.cover}
          alt=""
          width={size === 'lg' ? 960 : 560}
          height={size === 'lg' ? 540 : 315}
          sizes={size === 'lg' ? '(max-width: 760px) 100vw, 640px' : '(max-width: 640px) 90vw, 360px'}
          fallback={<Portal seed={hashOf(post.title)} rings={6} rx={0.5} ry={0.5} sq={3} core={0.2} drift={[0.1, 0.08]} wobble={0.1} spin={[0, 24, -20][hashOf(post.title) % 3]} ball />}
        />
      </SmartLink>
      <div className="nqs-post__body">
        {post.category ? (
          <SmartLink href={post.category.href} className="nqs-chip">
            {post.category.name}
          </SmartLink>
        ) : null}
        <h3 className="nqs-post__title">
          <SmartLink href={post.href}>{post.title}</SmartLink>
        </h3>
        {excerpt && post.excerpt ? <p className="nqs-post__text">{post.excerpt}</p> : null}
        {meta ? (
          <p className="nqs-post__meta">
            {post.author ? <span className="nqs-post__by">{post.author.name}</span> : null}
            <time dateTime={post.dateIso}>{post.date}</time>
            <span>{post.readingTime}</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function BlogPosts({ section, settings, platform }: WidgetProps<BlogPostsSettings>) {
  const posts = ((section.resolved?.posts as ResolvedBlogPost[] | undefined) ?? []).map((post) => resolvedToCard(post, platform.locale));
  if (!posts.length) return null;

  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={<Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" arrow />}
      />
      <div className={cx('nqs-posts', settings.layout === 'list' ? 'nqs-posts--list' : 'nqs-posts--grid')}>
        {posts.map((post) => (
          <PostCard key={post.id} post={post} excerpt={settings.showExcerpt !== false} meta={settings.showMeta !== false} size={settings.layout === 'list' ? 'row' : 'md'} />
        ))}
      </div>
    </Section>
  );
}

export function BlogFeed({ settings, context }: WidgetProps<BlogFeedSettings>) {
  const feed = context?.blogFeed;
  if (!feed) return null;
  const layout = settings.layout ?? 'magazine';
  const lead = layout === 'magazine' && !feed.heading && !feed.pagination?.previous ? feed.posts[0] : null;
  const rest = lead ? feed.posts.slice(1) : feed.posts;
  const excerpt = settings.showExcerpt !== false;
  const meta = settings.showMeta !== false;

  return (
    <Section className="nqs-blog">
      <Heading
        eyebrow={feed.heading ? settings.title : settings.eyebrow}
        title={feed.heading?.title ?? settings.title}
        subtitle={feed.heading ? (feed.heading.description ?? undefined) : settings.subtitle}
      />

      {settings.showSearch !== false || settings.showCategories !== false ? (
        <div className="nqs-blog__tools">
          {settings.showCategories !== false ? <BlogCategoryNav feed={feed} /> : null}
          {settings.showSearch !== false ? <BlogSearchForm feed={feed} /> : null}
        </div>
      ) : null}

      {feed.empty ? (
        <div className="nqs-blog__empty">
          <p>{feed.searching ? feed.m.noResults : (settings.emptyText ?? '')}</p>
          {feed.searching ? <Action label={feed.m.clearSearch} href={feed.allHref} variant="ghost" /> : null}
        </div>
      ) : (
        <>
          {lead ? <PostCard post={lead} size="lg" excerpt={excerpt} meta={meta} /> : null}
          <div className={cx('nqs-posts', layout === 'list' ? 'nqs-posts--list' : 'nqs-posts--grid')}>
            {rest.map((post) => (
              <PostCard key={post.id} post={post} excerpt={excerpt} meta={meta} size={layout === 'list' ? 'row' : 'md'} />
            ))}
          </div>
          <BlogPagination feed={feed} />
        </>
      )}
    </Section>
  );
}

export function ArticleBody({ settings, context }: WidgetProps<ArticleSettings>) {
  const article = context?.article;
  if (!article) return null;
  const { post, m } = article;
  const toc = settings.showToc !== false && article.toc.length > 0;

  return (
    <Section className={cx('nqs-article', settings.width === 'wide' && 'nqs-article--wide')}>
      <ArticleBeacon article={article} />
      <header className="nqs-article__head">
        {post.category ? (
          <SmartLink href={post.category.href} className="nqs-chip">
            {post.category.name}
          </SmartLink>
        ) : null}
        <h1 className="nqs-article__title">{post.title}</h1>
        {post.excerpt ? <p className="nqs-article__lead">{post.excerpt}</p> : null}
        {settings.showMeta !== false ? (
          <div className="nqs-article__meta">
            {post.author ? (
              <SmartLink href={post.author.href} className="nqs-article__author">
                {post.author.avatar ? (
                  <SafeImage src={post.author.avatar} alt="" width={40} height={40} className="nqs-avatar nqs-avatar--img" />
                ) : (
                  <span className="nqs-avatar" aria-hidden="true">
                    {initial(post.author.name)}
                  </span>
                )}
                {post.author.name}
              </SmartLink>
            ) : null}
            <time dateTime={post.dateIso}>{m.publishedOn(post.date)}</time>
            <span>{post.readingTime}</span>
            {post.updated ? <span>{post.updated}</span> : null}
          </div>
        ) : null}
      </header>

      {settings.showCover !== false && post.cover ? (
        <figure className="nqs-article__cover">
          <SafeImage src={post.cover} alt="" width={1280} height={720} priority sizes="(max-width: 960px) 100vw, 960px" />
        </figure>
      ) : null}

      <div className={cx('nqs-article__layout', toc && 'nqs-article__layout--toc')}>
        {toc ? <ArticleToc article={article} /> : null}
        <div className="nqs-article__main">
          <BlogBody article={article} />
          {settings.showTags !== false ? <ArticleTags article={article} /> : null}
          {settings.showShare !== false ? <ArticleShareBar article={article} /> : null}
          {settings.showAuthorBox !== false && post.authorBox ? (
            <aside className="nqs-article__authorbox">
              {post.authorBox.avatar ? (
                <SafeImage src={post.authorBox.avatar} alt="" width={72} height={72} className="nqs-avatar nqs-avatar--img nqs-avatar--lg" />
              ) : (
                <span className="nqs-avatar nqs-avatar--lg" aria-hidden="true">
                  {initial(post.authorBox.name)}
                </span>
              )}
              <div>
                <p className="nqs-article__authorlabel">{m.aboutAuthor}</p>
                <SmartLink href={post.authorBox.href} className="nqs-article__authorname">
                  {post.authorBox.name}
                </SmartLink>
                {post.authorBox.title ? <p className="nqs-article__authortitle">{post.authorBox.title}</p> : null}
                {post.authorBox.bio ? <p>{post.authorBox.bio}</p> : null}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {settings.showRelated !== false && article.related.length ? (
        <div className="nqs-article__related">
          <h2 className="nqs-heading__title">{settings.relatedTitle || m.related}</h2>
          <div className="nqs-posts nqs-posts--grid">
            {article.related.slice(0, 3).map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
          <SmartLink href="/blog" className="nqs-article__all">
            {m.allPosts}
          </SmartLink>
        </div>
      ) : null}
    </Section>
  );
}
