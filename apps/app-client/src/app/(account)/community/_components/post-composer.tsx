"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { IconArrowRight, IconCircleCheckFilled, IconMessageCircle, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";

import {
  canInteract,
  COMMUNITY_LIMITS,
  type CommunityHome,
  type CommunityPost,
  useCommunityHome,
  useCommunityPost,
  useSaveCommunityPost,
  useSimilarCommunityPosts,
} from "../_hooks/use-community";
import { CommunityBody } from "./community-body";
import { CommunityGate } from "./community-gate";
import { COMMUNITY_ROUTE, communityPostHref, KIND_ICON } from "./community-meta";
import { RenewNotice } from "./renew-notice";

export function PostComposer({ id }: { id?: string }) {
  const home = useCommunityHome();
  return <CommunityGate query={home}>{(data) => (id ? <EditLoader id={id} home={data} /> : <Composer home={data} />)}</CommunityGate>;
}

function EditLoader({ id, home }: { id: string; home: CommunityHome }) {
  const post = useCommunityPost(id);
  if (post.isPending) return <Skeleton className="mx-auto h-[32rem] max-w-5xl rounded-2xl" />;
  if (post.error || !post.data || !post.data.mine) return <p className="py-16 text-center text-sm text-muted-foreground">{post.error?.message}</p>;
  return <Composer home={home} post={post.data} />;
}

function Composer({ home, post }: { home: CommunityHome; post?: CommunityPost }) {
  const t = useTranslations("community.compose");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const save = useSaveCommunityPost();

  const active = canInteract(home);
  const categories = home.categories.filter((row) => (!row.staffOnly || home.staff) && (active || row.openToInactive));
  const revision = post?.own?.revision;
  const [category, setCategory] = useState(post?.category?.key ?? params.get("category") ?? "");
  const [title, setTitle] = useState(revision?.title ?? post?.title ?? "");
  const [body, setBody] = useState(revision?.body ?? post?.body ?? "");
  const [tags, setTags] = useState<string[]>(post?.tags.map((tag) => tag.key) ?? []);
  const [preview, setPreview] = useState(false);
  const [similarText, setSimilarText] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setSimilarText(post ? "" : title), 500);
    return () => window.clearTimeout(timer);
  }, [title, post]);
  const similar = useSimilarCommunityPosts(similarText);

  const published = post?.own?.status === "published";
  const selected = categories.find((row) => row.key === category);
  const titleLength = title.trim().length;
  const bodyLength = body.trim().length;
  const ready =
    Boolean(selected) &&
    titleLength >= COMMUNITY_LIMITS.title.min &&
    titleLength <= COMMUNITY_LIMITS.title.max &&
    bodyLength >= COMMUNITY_LIMITS.body.min &&
    bodyLength <= COMMUNITY_LIMITS.body.max;
  const banned = home.me.bannedPermanently || Boolean(home.me.bannedUntil);

  if (home.access === "write" && !banned && !categories.length) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <RenewNotice home={home} />
      </div>
    );
  }

  if (home.access !== "write" || banned) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <p className="font-medium">{banned ? t("bannedTitle") : t("readOnlyTitle")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{banned ? t("bannedHint") : t("readOnlyHint")}</p>
      </div>
    );
  }

  const submit = () =>
    save.mutate(
      { id: post?._id, category, title, body, tags },
      { onSuccess: (result) => router.push(`${communityPostHref(result._id)}?sent=${result.revisionState ? "revision" : result.status}`) },
    );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={post ? communityPostHref(post._id) : COMMUNITY_ROUTE} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
        {post ? t("backToPost") : t("backToCommunity")}
      </Link>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
        <div className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
          {!active && <RenewNotice home={home} compact />}
          <header className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">{post ? t("editTitle") : t("title")}</h1>
            <p className="text-sm text-muted-foreground">{published ? t("editPublishedHint") : t("subtitle")}</p>
          </header>

          <fieldset className="space-y-2.5" disabled={published}>
            <legend className="mb-2.5 text-sm font-medium">{t("category")}</legend>
            <div role="radiogroup" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {categories.map((row) => {
                const Icon = KIND_ICON[row.kind];
                const active = row.key === category;
                return (
                  <button
                    key={row.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategory(row.key)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3 text-start outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
                      active ? "border-primary bg-primary/[0.05]" : "hover:border-primary/30 hover:bg-muted/40",
                    )}
                  >
                    <Icon className={cn("mt-0.5 size-6 shrink-0", active ? "text-primary" : "text-icon")} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{pickText(row.name, locale)}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{pickText(row.description, locale)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="community-title" className="flex items-baseline justify-between text-sm font-medium">
              {selected?.kind === "question" || !selected ? t("questionTitle") : t("postTitle")}
              <span dir="ltr" className={cn("text-xs font-normal tabular-nums", titleLength > COMMUNITY_LIMITS.title.max ? "text-destructive" : "text-muted-foreground")}>
                {titleLength} / {COMMUNITY_LIMITS.title.max}
              </span>
            </label>
            <Input
              id="community-title"
              value={title}
              dir="auto"
              maxLength={COMMUNITY_LIMITS.title.max + 20}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("titlePlaceholder")}
              className="h-11 text-base"
            />
            {similar.data && similar.data.length > 0 && (
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <IconSparkles className="size-4 text-primary" aria-hidden="true" />
                  {t("similar")}
                </p>
                <ul className="space-y-1">
                  {similar.data.map((row) => (
                    <li key={row._id}>
                      <Link href={communityPostHref(row._id)} target="_blank" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-card">
                        {row.solved ? (
                          <IconCircleCheckFilled className="size-4 shrink-0 text-success" aria-label={t("solved")} />
                        ) : (
                          <IconMessageCircle className="size-4 shrink-0 text-icon" aria-hidden="true" />
                        )}
                        <span className="min-w-0 flex-1 truncate" dir="auto">
                          {row.title}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">{t("answers", { count: row.answers })}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{t("body")}</span>
              <div className="flex rounded-lg border p-0.5 text-xs" role="tablist">
                {[false, true].map((mode) => (
                  <button
                    key={String(mode)}
                    type="button"
                    role="tab"
                    aria-selected={preview === mode}
                    onClick={() => setPreview(mode)}
                    className={cn("rounded-md px-2.5 py-1 transition-colors", preview === mode ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
                  >
                    {mode ? t("preview") : t("write")}
                  </button>
                ))}
              </div>
            </div>
            {preview ? (
              <div className="min-h-56 rounded-lg border bg-background px-4 py-3">
                {body.trim() ? <CommunityBody text={body} /> : <p className="text-sm text-muted-foreground">{t("previewEmpty")}</p>}
              </div>
            ) : (
              <Textarea
                value={body}
                dir="auto"
                maxLength={COMMUNITY_LIMITS.body.max + 500}
                onChange={(event) => setBody(event.target.value)}
                placeholder={t("bodyPlaceholder")}
                className="min-h-56 resize-y bg-background leading-relaxed"
              />
            )}
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>{t("formatHint")}</span>
              <span dir="ltr" className={cn("tabular-nums", bodyLength > COMMUNITY_LIMITS.body.max && "text-destructive")}>
                {bodyLength} / {COMMUNITY_LIMITS.body.max}
              </span>
            </div>
          </div>

          {home.tags.length > 0 && (
            <div className="space-y-2">
              <p className="flex items-baseline justify-between text-sm font-medium">
                {t("tags")}
                <span className="text-xs font-normal text-muted-foreground">{t("tagsHint", { count: COMMUNITY_LIMITS.tags })}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {home.tags.map((row) => {
                  const on = tags.includes(row.key);
                  return (
                    <button
                      key={row.key}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && tags.length >= COMMUNITY_LIMITS.tags}
                      onClick={() => setTags((current) => (on ? current.filter((key) => key !== row.key) : [...current, row.key]))}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40",
                        on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/40",
                      )}
                    >
                      {pickText(row.name, locale)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {save.error && <p className="text-sm text-destructive">{save.error.message}</p>}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-5">
            <p className="me-auto text-xs text-muted-foreground">{t("reviewNote")}</p>
            <Button variant="ghost" nativeButton={false} render={<Link href={post ? communityPostHref(post._id) : COMMUNITY_ROUTE} />}>
              {t("cancel")}
            </Button>
            <Button size="lg" disabled={!ready || save.isPending} onClick={submit}>
              {post ? t("saveEdit") : t("publish")}
            </Button>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
          <div className="rounded-2xl border bg-card p-4">
            <p className="text-sm font-semibold">{t("tips.title")}</p>
            <ul className="mt-3 space-y-2.5">
              {(["specific", "context", "tried", "one"] as const).map((tip, index) => (
                <li key={tip} className="flex gap-2.5 text-xs leading-relaxed text-muted-foreground">
                  <span className="mt-px font-semibold text-primary tabular-nums">{index + 1}</span>
                  {t(`tips.${tip}`)}
                </li>
              ))}
            </ul>
          </div>
          <p className="rounded-2xl border border-dashed px-4 py-3 text-xs leading-relaxed text-muted-foreground">{t("privacy")}</p>
        </aside>
      </div>
    </div>
  );
}
