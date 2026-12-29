import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import type { WidgetProps } from '@/types/theme';
import { ArticleBeacon, ArticleShareBar, ArticleTags, ArticleToc, BlogBody, BlogCategoryNav, BlogPagination, BlogSearchForm } from '@/views/blog/BlogParts';
import { resolvedToCard, type BlogCardModel, type ResolvedBlogPost } from '@/views/blog/model';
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
    <article className={cx('atr-post', `atr-post--${size}`)}>
      <SmartLink href={post.href} className="atr-post__cover" tabIndex={-1} aria-hidden="true">
        <SafeImage
          src={post.cover}
          alt=""
          width={size === 'lg' ? 960 : 560}
          height={size === 'lg' ? 540 : 315}
          sizes={size === 'lg' ? '(max-width: 760px) 100vw, 640px' : '(max-width: 640px) 90vw, 360px'}
          fallback={<span className="atr-post__glow" />}
        />
      </SmartLink>
      <div className="atr-post__body">
        {post.category ? (
          <SmartLink href={post.category.href} className="atr-chip">
            {post.category.name}
          </SmartLink>
        ) : null}
        <h3 className="atr-post__title">
          <SmartLink href={post.href}>{post.title}</SmartLink>
        </h3>
        {excerpt && post.excerpt ? <p className="atr-post__text">{post.excerpt}</p> : null}
        {meta ? (
          <p className="atr-post__meta">
            {post.author ? <span className="atr-post__by">{post.author.name}</span> : null}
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
      <div className={cx('atr-posts', settings.layout === 'list' ? 'atr-posts--list' : 'atr-posts--grid')}>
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
    <Section className="atr-blog">
      <Heading
        eyebrow={feed.heading ? settings.title : settings.eyebrow}
        title={feed.heading?.title ?? settings.title}
        subtitle={feed.heading ? (feed.heading.description ?? undefined) : settings.subtitle}
      />

      {settings.showSearch !== false || settings.showCategories !== false ? (
        <div className="atr-blog__tools">
          {settings.showCategories !== false ? <BlogCategoryNav feed={feed} /> : null}
          {settings.showSearch !== false ? <BlogSearchForm feed={feed} /> : null}
        </div>
      ) : null}

      {feed.empty ? (
        <div className="atr-blog__empty">
          <p>{feed.searching ? feed.m.noResults : (settings.emptyText ?? '')}</p>
          {feed.searching ? <Action label={feed.m.clearSearch} href={feed.allHref} variant="ghost" /> : null}
        </div>
      ) : (
        <>
          {lead ? <PostCard post={lead} size="lg" excerpt={excerpt} meta={meta} /> : null}
          <div className={cx('atr-posts', layout === 'list' ? 'atr-posts--list' : 'atr-posts--grid')}>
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
    <Section className={cx('atr-article', settings.width === 'wide' && 'atr-article--wide')}>
      <ArticleBeacon article={article} />
      <header className="atr-article__head">
        {post.category ? (
          <SmartLink href={post.category.href} className="atr-chip">
            {post.category.name}
          </SmartLink>
        ) : null}
        <h1 className="atr-article__title">{post.title}</h1>
        {post.excerpt ? <p className="atr-article__lead">{post.excerpt}</p> : null}
        {settings.showMeta !== false ? (
          <div className="atr-article__meta">
            {post.author ? (
              <SmartLink href={post.author.href} className="atr-article__author">
                {post.author.avatar ? (
                  <SafeImage src={post.author.avatar} alt="" width={40} height={40} className="atr-avatar atr-avatar--img" />
                ) : (
                  <span className="atr-avatar" aria-hidden="true">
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
        <figure className="atr-article__cover">
          <SafeImage src={post.cover} alt="" width={1280} height={720} priority sizes="(max-width: 960px) 100vw, 960px" />
        </figure>
      ) : null}

      <div className={cx('atr-article__layout', toc && 'atr-article__layout--toc')}>
        {toc ? <ArticleToc article={article} /> : null}
        <div className="atr-article__main">
          <BlogBody article={article} />
          {settings.showTags !== false ? <ArticleTags article={article} /> : null}
          {settings.showShare !== false ? <ArticleShareBar article={article} /> : null}
          {settings.showAuthorBox !== false && post.authorBox ? (
            <aside className="atr-article__authorbox">
              {post.authorBox.avatar ? (
                <SafeImage src={post.authorBox.avatar} alt="" width={72} height={72} className="atr-avatar atr-avatar--img atr-avatar--lg" />
              ) : (
                <span className="atr-avatar atr-avatar--lg" aria-hidden="true">
                  {initial(post.authorBox.name)}
                </span>
              )}
              <div>
                <p className="atr-article__authorlabel">{m.aboutAuthor}</p>
                <SmartLink href={post.authorBox.href} className="atr-article__authorname">
                  {post.authorBox.name}
                </SmartLink>
                {post.authorBox.title ? <p className="atr-article__authortitle">{post.authorBox.title}</p> : null}
                {post.authorBox.bio ? <p>{post.authorBox.bio}</p> : null}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {settings.showRelated !== false && article.related.length ? (
        <div className="atr-article__related">
          <h2 className="atr-heading__title">{settings.relatedTitle || m.related}</h2>
          <div className="atr-posts atr-posts--grid">
            {article.related.slice(0, 3).map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
          <SmartLink href="/blog" className="atr-article__all">
            {m.allPosts}
          </SmartLink>
        </div>
      ) : null}
    </Section>
  );
}
