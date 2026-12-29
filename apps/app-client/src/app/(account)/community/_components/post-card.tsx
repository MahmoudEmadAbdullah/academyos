"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { IconArrowBigUpFilled, IconCircleCheckFilled, IconEye, IconLock, IconMessageCircle, IconPinFilled } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";

import type { CommunityCard } from "../_hooks/use-community";
import { CommunityAuthor } from "./community-author";
import { communityPostHref, KIND_ICON } from "./community-meta";

export function PostCard({ post, compact }: { post: CommunityCard; compact?: boolean }) {
  const t = useTranslations("community");
  const locale = useLocale();
  const KindIcon = KIND_ICON[post.kind];

  return (
    <li
      className={cn(
        "group/card relative rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] focus-within:border-ring hover:border-primary/30 hover:shadow-sm sm:p-5",
        post.pinned && "border-primary/25 bg-gradient-to-br from-primary/[0.05] to-transparent",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <CommunityAuthor member={post.author} at={post.createdAt} />
        <div className="flex shrink-0 items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
          {post.pinned && (
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              <IconPinFilled className="size-3.5" aria-hidden="true" />
              {t("card.pinned")}
            </span>
          )}
          {post.locked && <IconLock className="size-3.5" aria-label={t("card.locked")} />}
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        <h3 className="text-[0.9375rem] font-semibold leading-snug sm:text-base" dir="auto">
          <Link
            href={communityPostHref(post._id)}
            className="outline-none transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover/card:text-primary"
          >
            {post.solved && <IconCircleCheckFilled className="me-1 inline size-[18px] -translate-y-px text-success" aria-label={t("card.solved")} />}
            {post.title}
          </Link>
        </h3>
        {!compact && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground" dir="auto">
            {post.excerpt}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {post.category && (
          <Badge variant="outline" bordered>
            <KindIcon aria-hidden="true" />
            {pickText(post.category.name, locale)}
          </Badge>
        )}
        {post.featureStatus && (
          <Badge variant={post.featureStatus === "shipped" ? "success" : post.featureStatus === "declined" ? "muted" : "default"}>{t(`feature.${post.featureStatus}`)}</Badge>
        )}
        {post.tags.map((tag) => (
          <Badge key={tag.key} variant="muted">
            {pickText(tag.name, locale)}
          </Badge>
        ))}
        {post.own && post.own.status !== "published" && (
          <Badge variant={post.own.status === "rejected" ? "destructive" : "warning"}>{t(`state.short.${post.own.status}`)}</Badge>
        )}
        <span className="ms-auto flex items-center gap-4 text-xs text-muted-foreground tabular-nums">
          <span className={cn("inline-flex items-center gap-1", post.counts.score > 0 && "text-primary")} title={t("card.votes", { count: post.counts.score })}>
            <IconArrowBigUpFilled className="size-4" aria-hidden="true" />
            {post.counts.score}
          </span>
          <span className={cn("inline-flex items-center gap-1", post.solved && "text-success")} title={t("card.answersTitle", { count: post.counts.answers })}>
            <IconMessageCircle className="size-4" aria-hidden="true" />
            {post.counts.answers}
          </span>
          <span className="inline-flex items-center gap-1" title={t("card.views", { count: post.counts.views })}>
            <IconEye className="size-4" aria-hidden="true" />
            {post.counts.views}
          </span>
        </span>
      </div>
    </li>
  );
}
