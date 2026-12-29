import type { Metadata } from "next";
import { IconBrandFacebook, IconBrandLinkedin, IconBrandWhatsapp, IconBrandX, IconCalendar, IconChevronLeft, IconClock } from "@easy-edu/icons";
import { notFound, permanentRedirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { FinalCta } from "@/components/sections/final-cta";
import { Footer } from "@/components/sections/footer";
import { Navbar } from "@/components/sections/navbar";
import { Aurora } from "@/components/ui/aurora";
import { ArrowForward } from "@/components/ui/icons";
import { startHref } from "@/config/links";
import { SITE_URL } from "@/config/site";
import { type Locale, routing } from "@/i18n/routing";
import {
  type BlogList,
  blogAuthorHref,
  blogCategoryHref,
  blogHref,
  blogTagHref,
  getBlogList,
  getBlogPost,
  headingAnchor,
  plainInline,
} from "@/lib/blog-api";

import { ArticleToc, CopyLink, ReadingProgress } from "./blog-article-client";
import { BlogBody, PostCard } from "./blog-parts";

export type BlogFilter = { category?: string; tag?: string; author?: string };

const pageOf = (value?: string) => Math.max(1, Math.min(Number.parseInt(value ?? "1", 10) || 1, 500));

function basePath(locale: string, filter: BlogFilter): string {
  if (filter.category) return blogCategoryHref(locale, filter.category);
  if (filter.tag) return blogTagHref(locale, filter.tag);
  if (filter.author) return blogAuthorHref(locale, filter.author);
  return blogHref(locale);
}

const pagePath = (base: string, page: number, search: string) => {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
};

async function heading(list: BlogList, search: string) {
  const t = await getTranslations("blog");
  if (list.category) return { title: list.category.seoTitle || list.category.name, lead: list.category.seoDescription || list.category.description || null };
  if (list.tag) return { title: t("tagged", { tag: list.tag.label }), lead: null };
  if (list.author) return { title: t("postsBy", { name: list.author.name }), lead: list.author.bio || null };
  if (search) return { title: t("results", { query: search }), lead: null };
  return { title: t("title"), lead: t("lead") };
}

export async function blogListMetadata(locale: string, filter: BlogFilter, search?: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "blog" });
  const list = await getBlogList(locale, filter.category ?? "", filter.tag ?? "", filter.author ?? "", "", 1);
  const head = list ? await heading(list, "") : { title: t("title"), lead: t("lead") };
  const path = basePath(locale, filter).replace(`/${locale}`, "");
  return {
    title: `${head.title} — ${t("brand")}`,
    description: head.lead ?? undefined,
    alternates: filter.category || filter.tag || filter.author
      ? { canonical: basePath(locale, filter) }
      : { canonical: `/${locale}/blog`, languages: Object.fromEntries(routing.locales.map((code) => [code, `/${code}/blog`])), types: { "application/rss+xml": `/${locale}/blog/rss.xml` } },
    robots: filter.tag || search ? { index: false, follow: true } : undefined,
    openGraph: { title: head.title, description: head.lead ?? undefined, url: `${SITE_URL}${path ? `/${locale}${path}` : `/${locale}/blog`}` },
  };
}

export async function BlogIndex({ locale, filter, page: rawPage, search: rawSearch }: { locale: Locale; filter: BlogFilter; page?: string; search?: string }) {
  const t = await getTranslations("blog");
  const search = (rawSearch ?? "").slice(0, 120);
  const page = pageOf(rawPage);
  const list = await getBlogList(locale, filter.category ?? "", filter.tag ?? "", filter.author ?? "", search, page);
  if (list?.notFound && (filter.category || filter.tag || filter.author)) notFound();

  const head = list ? await heading(list, search) : { title: t("title"), lead: t("lead") };
  const base = basePath(locale, filter);
  const filtered = Boolean(filter.category || filter.tag || filter.author || search);
  const lead = list && !filtered && page === 1 ? list.posts[0] : null;
  const rest = list ? (lead ? list.posts.slice(1) : list.posts) : [];

  return (
    <>
      <Navbar locale={locale} page="blog" />
      <main>
        <section className="sec bl-hero" id="top">
          <div className="wrap sec-head-center">
            <span className="lg-pill">{t("title")}</span>
            <h1 className="h2">{head.title}</h1>
            {head.lead && <p className="lead">{head.lead}</p>}
            <form className="bl-search" action={blogHref(locale)} method="get" role="search">
              <label className="sr-only" htmlFor="bl-q">
                {t("searchLabel")}
              </label>
              <input id="bl-q" name="q" type="search" defaultValue={search} placeholder={t("searchPlaceholder")} maxLength={120} />
              <button className="btn btn-p btn-sm" type="submit">
                {t("search")}
              </button>
            </form>
          </div>
        </section>

        <section className="bl-sec">
          <div className="wrap">
            {list && list.categories.length > 0 && (
              <nav className="bl-cats" aria-label={t("categories")}>
                <a href={blogHref(locale)} aria-current={!filter.category && !filter.tag && !filter.author ? "page" : undefined}>
                  {t("all")}
                </a>
                {list.categories.map((category) => (
                  <a key={category.id} href={blogCategoryHref(locale, category.slug)} aria-current={filter.category === category.slug ? "page" : undefined}>
                    {category.name}
                  </a>
                ))}
              </nav>
            )}

            {!list ? (
              <p className="bl-empty">{t("unavailable")}</p>
            ) : list.posts.length === 0 ? (
              <div className="bl-empty">
                <p>{search ? t("noResults") : t("empty")}</p>
                {search && (
                  <a className="btn btn-o btn-sm" href={blogHref(locale)}>
                    {t("all")}
                  </a>
                )}
              </div>
            ) : (
              <>
                {lead && <PostCard post={lead} locale={locale} large />}
                <div className="bl-grid">
                  {rest.map((post) => (
                    <PostCard key={post.id} post={post} locale={locale} />
                  ))}
                </div>
                {list.pages > 1 && (
                  <nav className="bl-pages" aria-label={t("pagination")}>
                    {page > 1 && (
                      <a className="btn btn-o btn-sm" href={pagePath(base, page - 1, search)} rel="prev">
                        {t("previous")}
                      </a>
                    )}
                    <span className="muted">{t("pageOf", { page, pages: list.pages })}</span>
                    {page < list.pages && (
                      <a className="btn btn-o btn-sm" href={pagePath(base, page + 1, search)} rel="next">
                        {t("next")}
                      </a>
                    )}
                  </nav>
                )}
              </>
            )}
          </div>
        </section>
        <FinalCta />
      </main>
      <Footer locale={locale} />
    </>
  );
}

export async function articleMetadata(locale: string, slug: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "blog" });
  const result = await getBlogPost(locale, slug);
  if (!result || result === "unavailable" || "redirect" in result) return { title: t("brand"), robots: { index: false } };
  const { post, translation } = result;
  const title = post.seo.title || post.title;
  const description = post.seo.description || post.excerpt || undefined;
  const image = post.seo.image || post.cover;
  return {
    title: `${title} — ${t("brand")}`,
    description,
    alternates: {
      canonical: blogHref(locale, post.slug),
      languages: translation ? { [locale]: blogHref(locale, post.slug), [translation.locale]: blogHref(translation.locale, translation.slug) } : undefined,
    },
    robots: post.seo.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      url: `${SITE_URL}${blogHref(locale, post.slug)}`,
      images: image ? [image] : undefined,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: post.author ? [post.author.name] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export async function BlogArticle({ locale, slug }: { locale: Locale; slug: string }) {
  const t = await getTranslations("blog");
  const format = await getFormatter();
  const result = await getBlogPost(locale, slug);
  if (result === "unavailable") {
    return (
      <>
        <Navbar locale={locale} page="blog" />
        <main className="sec">
          <p className="wrap bl-empty">{t("unavailable")}</p>
        </main>
        <Footer locale={locale} />
      </>
    );
  }
  if (!result) notFound();
  if ("redirect" in result) permanentRedirect(blogHref(locale, result.redirect));

  const { post, related, translation } = result;
  const anchors = new Map(post.body.filter((block) => block.type === "heading").map((block) => [block.id, headingAnchor(block.id)]));
  const toc = post.body.flatMap((block) => (block.type === "heading" ? [{ id: anchors.get(block.id)!, text: plainInline(block.text), sub: block.level === 3 }] : []));
  const updated = new Date(post.updatedAt).getTime() - new Date(post.publishedAt).getTime() > 24 * 60 * 60 * 1000;
  const url = `${SITE_URL}${blogHref(locale, post.slug)}`;
  const faq = post.body.flatMap((block) => (block.type === "faq" ? block.faq : []));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.seo.description || post.excerpt,
        image: post.seo.image || post.cover || undefined,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: post.author ? { "@type": "Person", name: post.author.name } : { "@type": "Organization", name: "AcademyOS" },
        publisher: { "@type": "Organization", name: "AcademyOS", url: SITE_URL },
        mainEntityOfPage: url,
        inLanguage: locale,
      },
      ...(faq.length
        ? [{ "@type": "FAQPage", mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: plainInline(item.a) } })) }]
        : []),
    ],
  };

  const share = encodeURIComponent(url);
  const shareText = encodeURIComponent(post.title);
  const shares = [
    { key: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${shareText}%20${share}`, Icon: IconBrandWhatsapp },
    { key: "facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${share}`, Icon: IconBrandFacebook },
    { key: "linkedin", label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${share}`, Icon: IconBrandLinkedin },
    { key: "x", label: "X", href: `https://x.com/intent/post?url=${share}&text=${shareText}`, Icon: IconBrandX },
  ];
  const hasToc = toc.length >= 2;

  return (
    <>
      <Navbar
        locale={locale}
        overlay
        page={translation ? `blog/${encodeURIComponent(post.slug)}` : "blog"}
        otherPage={translation ? `blog/${encodeURIComponent(translation.slug)}` : "blog"}
      />
      <ReadingProgress target="ba-body" />
      <main>
        <article className="ba">
          <header className="aur ba-hero" id="top">
            <Aurora grid veil="linear-gradient(to bottom,rgb(6 18 43/55%),rgb(6 18 43/90%))" />
            <div className="wrap ba-hero-in">
              <nav className="ba-crumbs" aria-label={t("breadcrumbs")}>
                <a href={`/${locale}`}>{t("home")}</a>
                <IconChevronLeft className="i ba-crumbs-sep" aria-hidden="true" />
                <a href={blogHref(locale)}>{t("title")}</a>
                {post.category && (
                  <>
                    <IconChevronLeft className="i ba-crumbs-sep" aria-hidden="true" />
                    <a href={blogCategoryHref(locale, post.category.slug)} className="ba-crumbs-cat">
                      {post.category.name}
                    </a>
                  </>
                )}
              </nav>
              <h1 className="ba-title">{post.title}</h1>
              {post.excerpt && <p className="ba-lead">{post.excerpt}</p>}
              <div className="ba-meta">
                {post.author && (
                  <a className="ba-meta-author" href={blogAuthorHref(locale, post.author.slug)}>
                    {post.author.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={post.author.avatar} alt="" />
                    ) : (
                      <span className="ba-avatar-i">{post.author.name.charAt(0)}</span>
                    )}
                    <span className="ba-meta-who">
                      <b>{post.author.name}</b>
                      {post.author.title && <small>{post.author.title}</small>}
                    </span>
                  </a>
                )}
                <span className="ba-meta-item">
                  <IconCalendar className="i" aria-hidden="true" />
                  <time dateTime={post.publishedAt}>{format.dateTime(new Date(post.publishedAt), { dateStyle: "long" })}</time>
                </span>
                <span className="ba-meta-item">
                  <IconClock className="i" aria-hidden="true" />
                  {t("readingTime", { count: post.readingMinutes })}
                </span>
                {updated && <span className="ba-meta-item">{t("updated", { date: format.dateTime(new Date(post.updatedAt), { dateStyle: "long" }) })}</span>}
              </div>
            </div>
          </header>

          {post.cover && (
            <div className="wrap ba-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.cover} alt="" fetchPriority="high" />
            </div>
          )}

          <div className={post.cover ? "wrap ba-grid" : "wrap ba-grid ba-grid-flush"}>
            <div className="ba-main" id="ba-body">
              {hasToc && (
                <details className="ba-toc-m">
                  <summary>{t("contents")}</summary>
                  <ArticleToc items={toc} label={t("contents")} />
                </details>
              )}
              <div className="ba-paper">
                <BlogBody blocks={post.body} slug={post.slug} anchors={anchors} />
                {post.tags.length > 0 && (
                  <ul className="ba-tags" aria-label={t("tags")}>
                    {post.tags.map((tag) => (
                      <li key={tag.slug}>
                        <a href={blogTagHref(locale, tag.slug)}>#{tag.label}</a>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="ba-share">
                  <p>{t("share")}</p>
                  <div className="ba-share-links">
                    {shares.map(({ key, label, href, Icon }) => (
                      <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={t("shareOn", { network: label })} title={label}>
                        <Icon className="i" aria-hidden="true" />
                      </a>
                    ))}
                    <CopyLink url={url} label={t("copyLink")} done={t("copied")} />
                  </div>
                </div>
              </div>
              {post.author && (
                <aside className="ba-author">
                  {post.author.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.author.avatar} alt="" />
                  ) : (
                    <span className="ba-avatar-i">{post.author.name.charAt(0)}</span>
                  )}
                  <div>
                    <p className="ba-author-k">{t("aboutAuthor")}</p>
                    <a className="ba-author-n" href={blogAuthorHref(locale, post.author.slug)}>
                      {post.author.name}
                    </a>
                    {post.author.title && <p className="muted">{post.author.title}</p>}
                    {post.author.bio && <p className="ba-author-bio">{post.author.bio}</p>}
                  </div>
                </aside>
              )}
            </div>

            <aside className="ba-aside">
              <div className="ba-aside-in">
                {hasToc && <ArticleToc items={toc} label={t("contents")} />}
                <div className="ba-promo">
                  <svg className="ba-promo-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                    <path d="M12 50 29.5 17Q32 12.5 34.5 17L52 50" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="32" cy="42" r="4.6" fill="var(--coral)" />
                  </svg>
                  <p className="ba-promo-t">{t("promoTitle")}</p>
                  <p className="ba-promo-d">{t("promoText")}</p>
                  <a className="btn btn-w btn-sm" href={startHref(`blog.${post.slug}`)}>
                    {t("promoCta")}
                    <ArrowForward />
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </article>

        {related.length > 0 && (
          <section className="bl-sec ba-related">
            <div className="wrap">
              <div className="ba-related-head">
                <h2 className="bl-related-t">{t("related")}</h2>
                <a href={blogHref(locale)} className="ba-related-all">
                  {t("all")}
                  <ArrowForward />
                </a>
              </div>
              <div className="bl-grid">
                {related.slice(0, 3).map((item) => (
                  <PostCard key={item.id} post={item} locale={locale} />
                ))}
              </div>
            </div>
          </section>
        )}
        <FinalCta />
      </main>
      <Footer locale={locale} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
