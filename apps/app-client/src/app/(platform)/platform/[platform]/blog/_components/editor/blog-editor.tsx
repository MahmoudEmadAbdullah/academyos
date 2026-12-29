"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconArrowRight, IconExternalLink, IconEye, IconPencil } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { ApiError } from "@/lib/apis/graphql-client";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformCourses } from "../../../courses/_hooks/use-platform-courses";
import {
  BLOG_LIMITS,
  type BlogContent,
  type BlogPostDetail,
  editableContent,
  toContentInput,
  useBlogPost,
  useBlogTaxonomy,
  usePostMutation,
} from "../../_hooks/use-blog";
import { StateBadge } from "../state-badge";
import { BlockList } from "./block-list";
import { BlogPreview } from "./blog-preview";
import { OrganizePanel, PublishPanel, SeoPanel } from "./side-panels";

const AUTOSAVE_MS = 2500;

const EMPTY: BlogContent = {
  title: "",
  excerpt: "",
  cover: null,
  coverUrl: null,
  body: [],
  categoryId: null,
  authorId: null,
  tags: [],
  seo: { title: null, description: null, image: null, imageUrl: null, noindex: false },
  savedAt: null,
};

export function BlogEditor({ postId }: { postId: string | null }) {
  const post = useBlogPost(postId);
  if (postId && post.isPending) return <EditorSkeleton />;
  if (postId && (post.error || !post.data)) return <LoadFailed onRetry={() => post.refetch()} />;
  return <Editor key={post.data?.id ?? "new"} post={post.data ?? null} />;
}

function Editor({ post }: { post: BlogPostDetail | null }) {
  const t = useTranslations("blog");
  const router = useRouter();
  const { subdomain, can, platform } = usePlatform();
  const canWrite = can("PLATFORM_BLOG_WRITE");
  const taxonomy = useBlogTaxonomy();
  const courses = usePlatformCourses({ limit: 100 });

  const [content, setContent] = useState<BlogContent>(() => (post ? editableContent(post) : EMPTY));
  const [revision, setRevision] = useState(post?.revision ?? 0);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [conflict, setConflict] = useState(false);

  const create = usePostMutation<{ input: Record<string, unknown> }>("create", "createBlogPost");
  const save = usePostMutation<{ id: string; revision: number; input: Record<string, unknown> }>("save", "saveBlogPost");
  const latest = useRef(content);
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    latest.current = content;
    dirtyRef.current = dirty;
  }, [content, dirty]);

  const edit = (patch: Partial<BlogContent>) => {
    setContent((current) => ({ ...current, ...patch }));
    setDirty(true);
  };

  const revisionRef = useRef(revision);

  const accept = (next: BlogPostDetail) => {
    revisionRef.current = next.revision;
    setRevision(next.revision);
  };

  const persist = async (): Promise<number | null> => {
    if (!canWrite || conflict) return null;
    const snapshot = latest.current;
    const input = toContentInput(snapshot) as unknown as Record<string, unknown>;
    try {
      if (!post) {
        if (!snapshot.title.trim()) return null;
        const created = await create.mutateAsync({ input });
        router.replace(platformHref(subdomain, `/blog/${created.post.id}`));
        return null;
      }
      if (!dirtyRef.current) return revisionRef.current;
      const saved = await save.mutateAsync({ id: post.id, revision: revisionRef.current, input });
      accept(saved.post);
      if (latest.current === snapshot) setDirty(false);
      return saved.post.revision;
    } catch (error) {
      if (error instanceof ApiError && error.code === "BLOG_DRAFT_CONFLICT") setConflict(true);
      return null;
    }
  };

  useEffect(() => {
    if (!dirty || create.isPending || save.isPending) return;
    const timer = setTimeout(() => void persist(), AUTOSAVE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, dirty, create.isPending, save.isPending]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const courseNames = useMemo(() => new Map((courses.data?.data ?? []).map((course) => [course._id, course.title])), [courses.data]);
  const saving = create.isPending || save.isPending;
  const saveError = (create.error ?? save.error) && !conflict ? (create.error ?? save.error)?.message : null;
  const status = conflict ? t("editor.conflict") : saving ? t("editor.saving") : dirty ? t("editor.unsaved") : post ? t("editor.saved") : t("editor.newHint");
  const siteUrl = post?.state === "published" && platform.url ? `${platform.url.replace(/\/$/, "")}/blog/${encodeURIComponent(post.slug)}` : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={platformHref(subdomain, "/blog")} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <IconArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
          {t("back")}
        </Link>
        {post && <StateBadge state={post.state} />}
        {post?.draft && <span className="rounded-full bg-warning/10 px-2.5 py-0.5 text-xs text-warning">{t("hasDraft")}</span>}
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {status}
        </span>
        <div className="ms-auto flex gap-2">
          {siteUrl && (
            <Button variant="ghost" size="sm" nativeButton={false} render={<a href={siteUrl} target="_blank" rel="noreferrer" />}>
              <IconExternalLink data-icon="inline-start" />
              {t("editor.viewOnSite")}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setPreview((value) => !value)}>
            {preview ? <IconPencil data-icon="inline-start" /> : <IconEye data-icon="inline-start" />}
            {preview ? t("editor.edit") : t("editor.preview")}
          </Button>
          {canWrite && (
            <Button size="sm" variant="secondary" disabled={saving || !dirty || conflict || !content.title.trim()} onClick={() => void persist()}>
              {t("editor.save")}
            </Button>
          )}
        </div>
      </div>

      {conflict && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {t("editor.conflictHint")}
            <Button size="sm" variant="outline" onClick={() => window.location.reload()}>
              {t("editor.reload")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {saveError && <p className="text-sm text-destructive">{saveError}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          {preview ? (
            <div className="rounded-2xl border bg-card p-6 sm:p-10">
              <BlogPreview title={content.title} excerpt={content.excerpt} coverUrl={content.coverUrl} body={content.body} courseNames={courseNames} />
            </div>
          ) : (
            <>
              <Textarea
                rows={1}
                value={content.title}
                disabled={!canWrite}
                maxLength={BLOG_LIMITS.title}
                placeholder={t("editor.titlePlaceholder")}
                aria-label={t("editor.title")}
                onChange={(event) => edit({ title: event.target.value.replace(/\s*\n+\s*/g, " ") })}
                onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
                className="min-h-0 resize-none border-0 bg-transparent px-0 py-1 text-3xl leading-snug font-bold shadow-none focus-visible:ring-0 md:text-3xl"
              />
              <Textarea
                value={content.excerpt}
                disabled={!canWrite}
                maxLength={BLOG_LIMITS.excerpt}
                rows={2}
                placeholder={t("editor.excerptPlaceholder")}
                aria-label={t("editor.excerpt")}
                onChange={(event) => edit({ excerpt: event.target.value })}
                className="min-h-0 resize-none border-0 bg-transparent px-0 text-lg text-muted-foreground shadow-none focus-visible:ring-0"
              />
              <BlockList blocks={content.body} disabled={!canWrite} onChange={(body) => edit({ body })} />
            </>
          )}
        </div>

        <aside className="space-y-4">
          {post ? (
            <PublishPanel post={post} saving={saving} conflict={conflict} flush={persist} onAccepted={accept} onConflict={() => setConflict(true)} />
          ) : (
            <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">{t("editor.newHint")}</p>
          )}
          <OrganizePanel content={content} taxonomy={taxonomy.data} disabled={!canWrite} onChange={edit} post={post} onAccepted={accept} />
          <SeoPanel content={content} disabled={!canWrite} onChange={edit} slug={post?.slug ?? null} siteUrl={platform.url ?? ""} />
        </aside>
      </div>
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        <Skeleton className="h-12 w-2/3 rounded-xl" />
        <Skeleton className="h-8 w-full rounded-xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("blog");
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border py-12 text-center">
      <p className="text-sm text-muted-foreground">{t("loadError")}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  );
}
