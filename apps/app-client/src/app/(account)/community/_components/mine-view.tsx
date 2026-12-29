"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconCircleCheckFilled, IconMessageCircle, IconMessages } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type CommunityHome, useAppealCommunityRejection, useCommunityHome, useMyCommunityAnswers, useMyCommunityPosts } from "../_hooks/use-community";
import { CommunityAuthor } from "./community-author";
import { CommunityGate } from "./community-gate";
import { CommunityLayout } from "./community-layout";
import { communityPostHref } from "./community-meta";
import { PostCard } from "./post-card";
import { StatusBanner } from "./status-banner";

export function MineView() {
  const home = useCommunityHome();
  return <CommunityGate query={home}>{(data) => <Mine home={data} />}</CommunityGate>;
}

function Mine({ home }: { home: CommunityHome }) {
  const t = useTranslations("community.mine");
  const [tab, setTab] = useState<"posts" | "answers">("posts");
  const posts = useMyCommunityPosts(tab === "posts");
  const answers = useMyCommunityAnswers(tab === "answers");
  const appeal = useAppealCommunityRejection();
  const stats = home.me.member?.stats;

  const postItems = posts.data?.pages.flatMap((page) => page.items) ?? [];
  const answerItems = answers.data?.pages.flatMap((page) => page.items) ?? [];
  const active = tab === "posts" ? posts : answers;
  const empty = tab === "posts" ? postItems.length === 0 : answerItems.length === 0;

  return (
    <CommunityLayout home={home} section="mine">
      <div className="space-y-4">
        <header className="px-1">
          <h1 className="text-lg font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
        </header>
        <div className="grid grid-cols-3 overflow-hidden rounded-2xl border bg-card">
          {(["posts", "answers", "accepted"] as const).map((key, index) => (
            <div key={key} className={cn("px-4 py-4 sm:px-6", index > 0 && "border-s")}>
              <p className="text-2xl font-semibold tabular-nums">{stats?.[key] ?? 0}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t(`stats.${key}`, { count: stats?.[key] ?? 0 })}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-1 rounded-xl border bg-card p-1" role="tablist">
          {(["posts", "answers"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn("flex-1 rounded-lg px-3 py-2 text-sm transition-colors", tab === value ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {t(`tabs.${value}`)}
            </button>
          ))}
        </div>

        {active.isPending ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : empty ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
            <IconMessages className="size-9 text-icon" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{t(`empty.${tab}`)}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </div>
        ) : tab === "posts" ? (
          <ul className="space-y-3">
            {postItems.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
            {answerItems.map((answer) => (
              <li key={answer._id} className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
                <StatusBanner own={answer.own} appealing={appeal.isPending} onAppeal={() => appeal.mutate({ type: "answer", id: answer._id })} />
                {answer.post ? (
                  <Link href={`${communityPostHref(answer.post._id)}#answer-${answer._id}`} className="flex items-start gap-2 font-medium hover:text-primary" dir="auto">
                    {answer.accepted ? (
                      <IconCircleCheckFilled className="mt-0.5 size-[18px] shrink-0 text-success" aria-label={t("accepted")} />
                    ) : (
                      <IconMessageCircle className="mt-0.5 size-[18px] shrink-0 text-icon" aria-hidden="true" />
                    )}
                    {answer.post.title}
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("postGone")}</p>
                )}
                <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground" dir="auto">
                  {answer.excerpt}
                </p>
                <div className="flex items-center gap-2">
                  <CommunityAuthor member={home.me.member} at={answer.createdAt} size="sm" />
                  {answer.accepted && <Badge variant="success">{t("accepted")}</Badge>}
                  <span className="ms-auto text-xs text-muted-foreground tabular-nums">{t("score", { count: answer.score })}</span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {active.hasNextPage && (
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => active.fetchNextPage()} disabled={active.isFetchingNextPage}>
              {t("more")}
            </Button>
          </div>
        )}
      </div>
    </CommunityLayout>
  );
}
