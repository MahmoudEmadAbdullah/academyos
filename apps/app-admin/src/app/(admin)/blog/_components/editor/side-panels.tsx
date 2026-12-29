"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCalendarTime, IconTrash, IconX } from "@easy-edu/icons";
import { useBlogScope, blogPath } from "../../_hooks/blog-scope";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { ApiError } from "@/lib/apis/graphql-client";

import { BLOG_LIMITS, type BlogContent, type BlogPostDetail, type BlogTaxonomy, useBlogPosts, useDeleteBlogPosts, usePostMutation } from "../../_hooks/use-blog";
import { ImagePicker } from "./block-list";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const localValue = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function PublishPanel({
  post,
  saving,
  conflict,
  flush,
  onAccepted,
  onConflict,
}: {
  post: BlogPostDetail;
  saving: boolean;
  conflict: boolean;
  flush: () => Promise<number | null>;
  onAccepted: (post: BlogPostDetail) => void;
  onConflict: () => void;
}) {
  const t = useTranslations("blog.publish");
  const router = useRouter();
  const date = useDateFormat();
  const { subdomain, can } = useBlogScope();
  const canPublish = can("PLATFORM_BLOG_PUBLISH");

  const publish = usePostMutation<{ id: string; revision: number; at: string | null }>("publish", "publishAdminBlogPost");
  const unpublish = usePostMutation<{ id: string; revision: number }>("unpublish", "unpublishAdminBlogPost");
  const discard = usePostMutation<{ id: string; revision: number }>("discard", "discardAdminBlogPostDraft");
  const remove = useDeleteBlogPosts();
  const [scheduling, setScheduling] = useState(false);
  const [at, setAt] = useState(() => localValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));
  const busy = saving || publish.isPending || unpublish.isPending || discard.isPending || remove.isPending;
  const error = publish.error ?? unpublish.error ?? discard.error ?? remove.error;

  const run = async (action: (revision: number) => Promise<{ post: BlogPostDetail }>) => {
    const revision = await flush();
    if (revision === null) return;
    try {
      const result = await action(revision);
      onAccepted(result.post);
      setScheduling(false);
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "BLOG_DRAFT_CONFLICT") onConflict();
    }
  };

  const live = post.state === "published";
  const pending = Boolean(post.draft);

  return (
    <Panel title={t("title")}>
      <dl className="space-y-1.5 text-sm">
        {post.publishedAt && (
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">{post.state === "scheduled" ? t("scheduledFor") : t("publishedAt")}</dt>
            <dd>{date.long(post.publishedAt)}</dd>
          </div>
        )}
        {live && (
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">{t("views")}</dt>
            <dd className="tabular-nums">{post.views}</dd>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">{t("readingTime")}</dt>
          <dd>{t("minutes", { count: post.readingMinutes })}</dd>
        </div>
      </dl>

      {pending && <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">{t("pendingHint")}</p>}
      {!canPublish && <p className="text-xs text-muted-foreground">{t("noPermission")}</p>}

      {canPublish && !conflict && (
        <div className="space-y-2">
          <Button className="w-full" disabled={busy} onClick={() => run((revision) => publish.mutateAsync({ id: post.id, revision, at: null }))}>
            {live ? (pending ? t("publishChanges") : t("republish")) : t("publishNow")}
          </Button>

          {scheduling ? (
            <div className="space-y-2 rounded-lg border p-2.5">
              <Input type="datetime-local" value={at} min={localValue(new Date())} onChange={(event) => setAt(event.target.value)} aria-label={t("scheduleAt")} />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={busy || !at}
                  onClick={() => run((revision) => publish.mutateAsync({ id: post.id, revision, at: new Date(at).toISOString() }))}
                >
                  {t("confirmSchedule")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setScheduling(false)} aria-label={t("cancel")}>
                  <IconX className="size-4" />
                </Button>
              </div>
            </div>
          ) : (
            !live && (
              <Button variant="outline" className="w-full" disabled={busy} onClick={() => setScheduling(true)}>
                <IconCalendarTime data-icon="inline-start" />
                {post.state === "scheduled" ? t("reschedule") : t("schedule")}
              </Button>
            )
          )}

          {post.state !== "draft" && (
            <Button variant="ghost" className="w-full" disabled={busy} onClick={() => run((revision) => unpublish.mutateAsync({ id: post.id, revision }))}>
              {post.state === "scheduled" ? t("cancelSchedule") : t("unpublish")}
            </Button>
          )}
          {pending && (
            <Button
              variant="ghost"
              className="w-full"
              disabled={busy}
              onClick={async () => {
                if (!window.confirm(t("confirmDiscard"))) return;
                const result = await discard.mutateAsync({ id: post.id, revision: post.revision }).catch(() => null);
                if (result) window.location.reload();
              }}
            >
              {t("discard")}
            </Button>
          )}
          <Button
            variant="destructive"
            className="w-full"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(t("confirmDelete"))) return;
              remove.mutate([post.id], { onSuccess: () => router.push(blogPath("/blog")) });
            }}
          >
            <IconTrash data-icon="inline-start" />
            {t("delete")}
          </Button>
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error.message}</p>}
      {post.updatedBy && <p className="text-xs text-muted-foreground">{t("lastEdit", { name: post.updatedBy, date: date.long(post.updatedAt) })}</p>}
    </Panel>
  );
}

export function OrganizePanel({
  content,
  taxonomy,
  disabled,
  onChange,
  post,
  onAccepted,
  site = false,
  uploadImage,
}: {
  content: BlogContent;
  taxonomy: BlogTaxonomy | undefined;
  disabled: boolean;
  onChange: (patch: Partial<BlogContent>) => void;
  post: BlogPostDetail | null;
  onAccepted: (post: BlogPostDetail) => void;
  site?: boolean;
  uploadImage?: (file: File) => Promise<{ ref: string; url: string }>;
}) {
  const t = useTranslations("blog.organize");
  const [tag, setTag] = useState("");
  const featured = usePostMutation<{ id: string; featured: boolean }>("featured", "setAdminBlogPostFeatured");
  const slug = usePostMutation<{ id: string; slug: string }>("slug", "changeAdminBlogPostSlug");
  const [slugValue, setSlugValue] = useState(post?.slug ?? "");

  const addTag = () => {
    const label = tag.trim().replace(/^#/, "");
    if (!label || content.tags.length >= BLOG_LIMITS.tags || content.tags.some((item) => item.label.toLowerCase() === label.toLowerCase())) return setTag("");
    onChange({ tags: [...content.tags, { slug: label, label: label.slice(0, BLOG_LIMITS.tagLabel) }] });
    setTag("");
  };

  return (
    <Panel title={t("title")}>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">{t("category")}</span>
        <NativeSelect value={content.categoryId ?? ""} disabled={disabled} className="h-9 w-full" onChange={(event) => onChange({ categoryId: event.target.value || null })}>
          <option value="">{t("noCategory")}</option>
          {taxonomy?.categories.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </NativeSelect>
      </label>

      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">{t("author")}</span>
        <NativeSelect value={content.authorId ?? ""} disabled={disabled} className="h-9 w-full" onChange={(event) => onChange({ authorId: event.target.value || null })}>
          <option value="">{t("noAuthor")}</option>
          {taxonomy?.authors.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </NativeSelect>
      </label>

      <div className="space-y-1.5 text-sm">
        <span className="text-muted-foreground">{t("tags")}</span>
        {content.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {content.tags.map((item) => (
              <li key={item.label} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs">
                #{item.label}
                {!disabled && (
                  <button type="button" aria-label={t("removeTag", { tag: item.label })} onClick={() => onChange({ tags: content.tags.filter((row) => row !== item) })}>
                    <IconX className="size-3" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {!disabled && content.tags.length < BLOG_LIMITS.tags && (
          <Input
            value={tag}
            list="blog-tags"
            maxLength={BLOG_LIMITS.tagLabel}
            placeholder={t("tagPlaceholder")}
            onChange={(event) => setTag(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addTag();
              }
            }}
            onBlur={addTag}
          />
        )}
        <datalist id="blog-tags">
          {taxonomy?.tags.map((row) => <option key={row.slug} value={row.label} />)}
        </datalist>
      </div>

      <div className="space-y-1.5 text-sm">
        <span className="text-muted-foreground">{t("cover")}</span>
        {content.coverUrl && <img src={content.coverUrl} alt="" className="aspect-video w-full rounded-lg object-cover" />}
        {!disabled && (
          <div className="flex flex-wrap gap-2">
            <ImagePicker site={site} uploadImage={uploadImage} label={content.cover ? t("changeCover") : t("chooseCover")} onPick={(ref, url) => onChange({ cover: ref, coverUrl: url })} />
            {content.cover && (
              <Button size="sm" variant="ghost" onClick={() => onChange({ cover: null, coverUrl: null })}>
                {t("removeCover")}
              </Button>
            )}
          </div>
        )}
      </div>

      {post && (
        <>
          <label className="flex items-center justify-between gap-2 text-sm">
            <span>{t("featured")}</span>
            <Switch
              checked={post.featured}
              disabled={disabled || featured.isPending}
              onCheckedChange={(value) => featured.mutate({ id: post.id, featured: value }, { onSuccess: (result) => onAccepted(result.post) })}
            />
          </label>

          <div className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">{t("slug")}</span>
            <div className="flex gap-2">
              <Input dir="ltr" value={slugValue} disabled={disabled} maxLength={BLOG_LIMITS.slug} onChange={(event) => setSlugValue(event.target.value)} />
              <Button
                size="sm"
                variant="outline"
                disabled={disabled || slug.isPending || !slugValue.trim() || slugValue === post.slug}
                onClick={() => slug.mutate({ id: post.id, slug: slugValue }, { onSuccess: (result) => { onAccepted(result.post); setSlugValue(result.post.slug); } })}
              >
                {t("changeSlug")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{post.state === "draft" ? t("slugHintDraft") : t("slugHint")}</p>
            {slug.error && <p className="text-xs text-destructive">{slug.error.message}</p>}
          </div>
        </>
      )}
    </Panel>
  );
}

export function SeoPanel({
  content,
  disabled,
  onChange,
  slug,
  siteUrl,
  site = false,
  uploadImage,
}: {
  content: BlogContent;
  disabled: boolean;
  onChange: (patch: Partial<BlogContent>) => void;
  slug: string | null;
  siteUrl: string;
  site?: boolean;
  uploadImage?: (file: File) => Promise<{ ref: string; url: string }>;
}) {
  const t = useTranslations("blog.seo");
  const seo = content.seo;
  const set = (patch: Partial<BlogContent["seo"]>) => onChange({ seo: { ...seo, ...patch } });
  const title = seo.title || content.title || t("untitled");
  const description = seo.description || content.excerpt || t("autoDescription");

  return (
    <Panel title={t("title")}>
      <div className="space-y-1 rounded-lg border bg-background p-3" aria-label={t("googlePreview")}>
        <p className="truncate text-xs text-success" dir="ltr">
          {`${siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}/blog/${slug ?? "…"}`}
        </p>
        <p className="line-clamp-1 text-base text-primary">{title}</p>
        <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
      </div>

      <label className="block space-y-1 text-sm">
        <span className="flex justify-between text-muted-foreground">
          {t("seoTitle")}
          <span className="tabular-nums">{(seo.title ?? "").length}/{BLOG_LIMITS.seoTitle}</span>
        </span>
        <Input value={seo.title ?? ""} disabled={disabled} maxLength={BLOG_LIMITS.seoTitle} placeholder={content.title} onChange={(event) => set({ title: event.target.value || null })} />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="flex justify-between text-muted-foreground">
          {t("seoDescription")}
          <span className="tabular-nums">{(seo.description ?? "").length}/{BLOG_LIMITS.seoDescription}</span>
        </span>
        <Textarea value={seo.description ?? ""} disabled={disabled} rows={3} maxLength={BLOG_LIMITS.seoDescription} placeholder={content.excerpt} onChange={(event) => set({ description: event.target.value || null })} />
      </label>

      <div className="space-y-1.5 text-sm">
        <span className="text-muted-foreground">{t("image")}</span>
        {seo.imageUrl && <img src={seo.imageUrl} alt="" className="aspect-[1.91/1] w-full rounded-lg object-cover" />}
        {!disabled && (
          <div className="flex flex-wrap gap-2">
            <ImagePicker site={site} uploadImage={uploadImage} label={seo.image ? t("changeImage") : t("chooseImage")} onPick={(ref, url) => set({ image: ref, imageUrl: url })} />
            {seo.image && (
              <Button size="sm" variant="ghost" onClick={() => set({ image: null, imageUrl: null })}>
                {t("removeImage")}
              </Button>
            )}
          </div>
        )}
        <p className="text-xs text-muted-foreground">{t("imageHint")}</p>
      </div>

      <label className="flex items-center justify-between gap-2 text-sm">
        <span>{t("noindex")}</span>
        <Switch checked={seo.noindex} disabled={disabled} onCheckedChange={(noindex) => set({ noindex })} />
      </label>
    </Panel>
  );
}

export function TranslationPanel({ post, disabled, onAccepted }: { post: BlogPostDetail; disabled: boolean; onAccepted: (post: BlogPostDetail) => void }) {
  const t = useTranslations("blog.translation");
  const other = post.locale === "en" ? "ar" : "en";
  const candidates = useBlogPosts({ filter: "all", search: "", category: "", page: 1, limit: 48, locale: other, selected: post.translationOf ? [post.translationOf] : [] });
  const link = usePostMutation<{ id: string; other: string | null }>("link", "linkAdminBlogTranslation");

  return (
    <Panel title={t("title")}>
      <p className="text-xs text-muted-foreground">{t("hint", { locale: other.toUpperCase() })}</p>
      <NativeSelect
        value={post.translationOf ?? ""}
        disabled={disabled || link.isPending}
        className="h-9 w-full"
        aria-label={t("title")}
        onChange={(event) => link.mutate({ id: post.id, other: event.target.value || null }, { onSuccess: (result) => onAccepted(result.post) })}
      >
        <option value="">{t("none")}</option>
        {candidates.data?.posts.map((row) => (
          <option key={row.id} value={row.id}>
            {row.title}
          </option>
        ))}
      </NativeSelect>
      {link.error && <p className="text-xs text-destructive">{link.error.message}</p>}
    </Panel>
  );
}
