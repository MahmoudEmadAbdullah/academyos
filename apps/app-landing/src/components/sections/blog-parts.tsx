import { Fragment } from "react";
import { IconAlertTriangle, IconBulb, IconInfoCircle } from "@easy-edu/icons";
import { getFormatter, getTranslations } from "next-intl/server";

import { startHref } from "@/config/links";
import { type BlogBlock, type BlogPostSummary, blogAuthorHref, blogCategoryHref, blogHref, parseInline } from "@/lib/blog-api";

export function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, index) => {
        if (part.kind === "bold") return <strong key={index}>{part.text}</strong>;
        if (part.kind === "italic") return <em key={index}>{part.text}</em>;
        if (part.kind === "link") {
          const external = /^https?:/i.test(part.href);
          return (
            <a key={index} href={part.href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
              {part.text}
            </a>
          );
        }
        return <Fragment key={index}>{part.text}</Fragment>;
      })}
    </>
  );
}

function ctaHref(href: string, slug: string): string {
  return /^\/?(start|register|signup)\b/.test(href.replace(/^https?:\/\/[^/]+/, "")) || href === "#start" ? startHref(`blog.${slug}`) : href;
}

const CALLOUT_ICON = { info: IconInfoCircle, tip: IconBulb, warning: IconAlertTriangle } as const;

export function BlogBody({ blocks, slug, anchors }: { blocks: BlogBlock[]; slug: string; anchors: Map<string, string> }) {
  return (
    <div className="bl-body">
      {blocks.map((block) => {
        switch (block.type) {
          case "paragraph":
            return (
              <p key={block.id}>
                <InlineText text={block.text} />
              </p>
            );
          case "heading":
            return block.level === 3 ? (
              <h3 key={block.id} id={anchors.get(block.id)}>
                <InlineText text={block.text} />
              </h3>
            ) : (
              <h2 key={block.id} id={anchors.get(block.id)}>
                <InlineText text={block.text} />
              </h2>
            );
          case "list": {
            const Tag = block.ordered ? "ol" : "ul";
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
          case "quote":
            return (
              <blockquote key={block.id}>
                <p>
                  <InlineText text={block.text} />
                </p>
                {block.cite && <cite>{block.cite}</cite>}
              </blockquote>
            );
          case "callout": {
            const Icon = CALLOUT_ICON[block.tone] ?? IconInfoCircle;
            return (
              <aside key={block.id} className={`bl-callout bl-callout-${block.tone}`} role="note">
                <Icon className="i bl-callout-i" aria-hidden="true" />
                <div>
                  <InlineText text={block.text} />
                </div>
              </aside>
            );
          }
          case "image":
            return block.url ? (
              <figure key={block.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.url} alt={block.alt ?? ""} loading="lazy" />
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            ) : null;
          case "video": {
            const src =
              block.provider === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(block.videoId)
                ? `https://www.youtube-nocookie.com/embed/${block.videoId}`
                : block.provider === "vimeo" && /^\d{6,12}$/.test(block.videoId)
                  ? `https://player.vimeo.com/video/${block.videoId}`
                  : null;
            return src ? (
              <figure key={block.id}>
                <div className="bl-frame">
                  <iframe src={src} title={block.caption ?? "video"} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                </div>
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            ) : null;
          }
          case "code":
            return (
              <pre key={block.id} dir="ltr" className="bl-code">
                <code>{block.text}</code>
              </pre>
            );
          case "cta":
            return (
              <div key={block.id} className="bl-cta">
                <svg className="bl-cta-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <path d="M12 50 29.5 17Q32 12.5 34.5 17L52 50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <p className="bl-cta-t">{block.title}</p>
                {block.text && (
                  <p>
                    <InlineText text={block.text} />
                  </p>
                )}
                <a className="btn btn-w btn-sm" href={ctaHref(block.href, slug)}>
                  {block.label}
                </a>
              </div>
            );
          case "faq":
            return (
              <div key={block.id} className="bl-faq">
                {block.faq.map((item, index) => (
                  <details key={index}>
                    <summary>{item.q}</summary>
                    <p>
                      <InlineText text={item.a} />
                    </p>
                  </details>
                ))}
              </div>
            );
          case "divider":
            return <hr key={block.id} />;
          default:
            return null;
        }
      })}
    </div>
  );
}

export async function PostCard({ post, locale, large = false }: { post: BlogPostSummary; locale: string; large?: boolean }) {
  const t = await getTranslations("blog");
  const format = await getFormatter();
  return (
    <article className={large ? "bl-card bl-card-lg" : "bl-card"}>
      <a href={blogHref(locale, post.slug)} className="bl-card-cover" tabIndex={-1} aria-hidden="true">
        {post.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover} alt="" loading="lazy" />
        ) : (
          <span className="bl-card-art" />
        )}
      </a>
      <div className="bl-card-body">
        {post.category && (
          <a className="chip" href={blogCategoryHref(locale, post.category.slug)}>
            {post.category.name}
          </a>
        )}
        <h3 className="bl-card-t">
          <a href={blogHref(locale, post.slug)}>{post.title}</a>
        </h3>
        {post.excerpt && <p className="bl-card-d">{post.excerpt}</p>}
        <p className="bl-meta">
          {post.author && <a href={blogAuthorHref(locale, post.author.slug)}>{post.author.name}</a>}
          <time dateTime={post.publishedAt}>{format.dateTime(new Date(post.publishedAt), { dateStyle: "long" })}</time>
          <span>{t("readingTime", { count: post.readingMinutes })}</span>
        </p>
      </div>
    </article>
  );
}
