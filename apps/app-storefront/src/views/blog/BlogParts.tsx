import { Fragment } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import { embedUrl, parseInline, safeLink } from '@/lib/blog-types';
import { ArticleShare, ViewBeacon } from './BlogClient';
import type { ArticleModel, BlogFeedModel } from './model';

export function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, index) => {
        if (part.kind === 'bold') return <strong key={index}>{part.text}</strong>;
        if (part.kind === 'italic') return <em key={index}>{part.text}</em>;
        if (part.kind === 'link') {
          const external = /^https?:/i.test(part.href);
          return external ? (
            <a key={index} href={part.href} target="_blank" rel="noopener noreferrer nofollow">
              {part.text}
            </a>
          ) : (
            <SmartLink key={index} href={part.href}>
              {part.text}
            </SmartLink>
          );
        }
        return <Fragment key={index}>{part.text}</Fragment>;
      })}
    </>
  );
}

export function BlogBody({ article }: { article: ArticleModel }) {
  const { m } = article;
  return (
    <div className="sc-blog-body">
      {article.post.body.map((block) => {
        switch (block.type) {
          case 'paragraph':
            return (
              <p key={block.id}>
                <InlineText text={block.text} />
              </p>
            );
          case 'heading': {
            const Tag = block.level === 3 ? 'h3' : 'h2';
            return (
              <Tag key={block.id} id={block.anchor} className="sc-blog-body__heading">
                <InlineText text={block.text} />
              </Tag>
            );
          }
          case 'list': {
            const Tag = block.ordered ? 'ol' : 'ul';
            return (
              <Tag key={block.id}>
                {block.items.map((item, index) => (
                  <li key={index}>
                    <InlineText text={item} />
                  </li>
                ))}
              </Tag>
            );
          }
          case 'quote':
            return (
              <blockquote key={block.id} className="sc-blog-body__quote">
                <p>
                  <InlineText text={block.text} />
                </p>
                {block.cite ? <cite>{block.cite}</cite> : null}
              </blockquote>
            );
          case 'callout':
            return (
              <aside key={block.id} className={`sc-blog-body__callout sc-blog-body__callout--${block.tone}`} role="note">
                <InlineText text={block.text} />
              </aside>
            );
          case 'image':
            return block.url ? (
              <figure key={block.id} className="sc-blog-body__figure">
                <SafeImage src={block.url} alt={block.alt ?? ''} width={1200} height={675} sizes="(max-width: 760px) 100vw, 720px" />
                {block.caption ? <figcaption>{block.caption}</figcaption> : null}
              </figure>
            ) : null;
          case 'video': {
            const src = embedUrl(block);
            return src ? (
              <figure key={block.id} className="sc-blog-body__figure sc-blog-body__video">
                <div className="sc-blog-body__frame">
                  <iframe src={src} title={block.caption ?? 'video'} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                </div>
                {block.caption ? <figcaption>{block.caption}</figcaption> : null}
              </figure>
            ) : null;
          }
          case 'code':
            return (
              <pre key={block.id} className="sc-blog-body__code" dir="ltr" data-language={block.language || undefined}>
                <code>{block.text}</code>
              </pre>
            );
          case 'course': {
            const course = block.courseCard;
            return (
              <SmartLink key={block.id} href={course.href} className="sc-blog-course">
                {course.cover ? (
                  <span className="sc-blog-course__cover">
                    <SafeImage src={course.cover} alt="" width={320} height={180} sizes="160px" />
                  </span>
                ) : null}
                <span className="sc-blog-course__body">
                  <strong className="sc-blog-course__title">{course.title}</strong>
                  {course.description ? <span className="sc-blog-course__text">{course.description}</span> : null}
                  <span className="sc-blog-course__foot">
                    {block.courseMeta ? <span className="sc-blog-course__meta">{block.courseMeta}</span> : null}
                    {block.coursePrice ? (
                      <span className="sc-blog-course__price" dir="auto">
                        {block.courseWas ? <s>{block.courseWas}</s> : null}
                        {block.coursePrice}
                      </span>
                    ) : null}
                    <span className="sc-button sc-blog-course__go">{block.label || m.courseCta}</span>
                  </span>
                </span>
              </SmartLink>
            );
          }
          case 'cta': {
            const href = safeLink(block.href);
            return (
              <div key={block.id} className="sc-blog-cta">
                <strong className="sc-blog-cta__title">{block.title}</strong>
                {block.text ? (
                  <p>
                    <InlineText text={block.text} />
                  </p>
                ) : null}
                {href ? (
                  <SmartLink href={href} className="sc-button">
                    {block.label}
                  </SmartLink>
                ) : null}
              </div>
            );
          }
          case 'faq':
            return (
              <div key={block.id} className="sc-blog-faq">
                {block.faq.map((item, index) => (
                  <details key={index} className="sc-blog-faq__item">
                    <summary>{item.q}</summary>
                    <p>
                      <InlineText text={item.a} />
                    </p>
                  </details>
                ))}
              </div>
            );
          case 'divider':
            return <hr key={block.id} className="sc-blog-body__divider" />;
          default:
            return null;
        }
      })}
    </div>
  );
}

export function ArticleToc({ article }: { article: ArticleModel }) {
  if (!article.toc.length) return null;
  return (
    <nav className="sc-blog-toc" aria-label={article.m.contents}>
      <p className="sc-blog-toc__title">{article.m.contents}</p>
      <ol>
        {article.toc.map((item) => (
          <li key={item.anchor} className={item.level === 3 ? 'sc-blog-toc__sub' : undefined}>
            <a href={`#${item.anchor}`}>{item.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ArticleShareBar({ article }: { article: ArticleModel }) {
  return <ArticleShare url={article.share.url} links={article.share.links} labels={{ share: article.m.share, copy: article.m.copyLink, copied: article.m.copied }} />;
}

export function ArticleTags({ article }: { article: ArticleModel }) {
  if (!article.post.tags.length) return null;
  return (
    <ul className="sc-blog-tags" aria-label={article.m.tags}>
      {article.post.tags.map((tag) => (
        <li key={tag.href}>
          <SmartLink href={tag.href}>#{tag.label}</SmartLink>
        </li>
      ))}
    </ul>
  );
}

export function ArticleBeacon({ article }: { article: ArticleModel }) {
  if (article.sample) return null;
  const slug = decodeURIComponent(article.post.href.split('/').pop() ?? '');
  return <ViewBeacon slug={slug} />;
}

export function BlogSearchForm({ feed }: { feed: BlogFeedModel }) {
  return (
    <form className="sc-blog-search" action={feed.search.action} method="get" role="search">
      <label className="sc-visually-hidden" htmlFor="sc-blog-q">
        {feed.m.searchLabel}
      </label>
      <input id="sc-blog-q" name="q" type="search" defaultValue={feed.search.value} placeholder={feed.m.searchPlaceholder} maxLength={120} />
      <button type="submit" className="sc-button">
        {feed.m.searchSubmit}
      </button>
    </form>
  );
}

export function BlogCategoryNav({ feed }: { feed: BlogFeedModel }) {
  if (!feed.categories.length) return null;
  return (
    <nav className="sc-blog-cats" aria-label={feed.m.categories}>
      <SmartLink href={feed.allHref} className="sc-blog-cats__item" aria-current={feed.allActive ? 'page' : undefined}>
        {feed.m.allPosts}
      </SmartLink>
      {feed.categories.map((category) => (
        <SmartLink key={category.href} href={category.href} className="sc-blog-cats__item" aria-current={category.active ? 'page' : undefined}>
          {category.name}
          {category.count ? <span className="sc-blog-cats__count">{category.count}</span> : null}
        </SmartLink>
      ))}
    </nav>
  );
}

export function BlogPagination({ feed }: { feed: BlogFeedModel }) {
  const pagination = feed.pagination;
  if (!pagination) return null;
  return (
    <nav className="sc-blog-pages" aria-label={feed.m.pagination}>
      {pagination.previous ? (
        <SmartLink href={pagination.previous} className="sc-blog-pages__step" rel="prev">
          {feed.m.previous}
        </SmartLink>
      ) : null}
      <ol>
        {pagination.pages.map((page) => (
          <li key={page.href}>
            <SmartLink href={page.href} aria-current={page.current ? 'page' : undefined}>
              {page.number}
            </SmartLink>
          </li>
        ))}
      </ol>
      {pagination.next ? (
        <SmartLink href={pagination.next} className="sc-blog-pages__step" rel="next">
          {feed.m.next}
        </SmartLink>
      ) : null}
    </nav>
  );
}
