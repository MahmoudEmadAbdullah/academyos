"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconMessages, IconSearch, IconUserSearch } from "@easy-edu/icons";
import { cn } from "cn";

import { SearchBar, type SearchTab } from "@/components/custom/search-bar";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";

import { COMMUNITY_SORTS, type CommunityHome, type CommunitySort, useCommunityHome, useCommunityPosts } from "../_hooks/use-community";
import { CommunityGate } from "./community-gate";
import { CommunityLayout, StartPostCard } from "./community-layout";
import { PostCard } from "./post-card";

export function CommunityHomeView() {
  const home = useCommunityHome();
  return <CommunityGate query={home}>{(data) => <Feed home={data} />}</CommunityGate>;
}

function Feed({ home }: { home: CommunityHome }) {
  const t = useTranslations("community");
  const locale = useLocale();
  const format = useFormatter();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const following = params.get("feed") === "following";
  const category = params.get("category");
  const tag = params.get("tag");
  const sortParam = params.get("sort");
  const sort: CommunitySort = COMMUNITY_SORTS.includes(sortParam as CommunitySort) ? (sortParam as CommunitySort) : "active";
  const [search, setSearch] = useState("");

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const posts = useCommunityPosts({ category, tag, sort, search, following });
  const items = posts.data?.pages.flatMap((page) => page.items) ?? [];
  const total = posts.data?.pages[0]?.total ?? 0;
  const currentCategory = home.categories.find((row) => row.key === category) ?? null;
  const currentTag = home.tags.find((row) => row.key === tag) ?? null;
  const plain = !following && !category && !tag && !search.trim() && sort === "active";
  const pinnedIds = new Set(home.pinned.map((row) => row._id));
  const banned = home.me.bannedPermanently || Boolean(home.me.bannedUntil);

  const tabs = useMemo<SearchTab<CommunitySort>[]>(() => COMMUNITY_SORTS.map((value) => ({ value, label: t(`sort.${value}`) })), [t]);

  return (
    <CommunityLayout home={home} section={following ? "following" : "home"}>
      <div className="space-y-4">
        <StartPostCard home={home} />

        {(banned || home.access === "read") && (
          <p className={cn("rounded-2xl border px-4 py-3 text-sm", banned ? "border-destructive/25 bg-destructive/[0.04] text-destructive" : "bg-muted/40 text-muted-foreground")}>
            {banned
              ? home.me.bannedPermanently
                ? t("banned.permanent")
                : t("banned.until", { date: format.dateTime(new Date(home.me.bannedUntil!), { day: "numeric", month: "long" }) })
              : t("readOnly")}
          </p>
        )}

        <div className="px-1 pt-1">
          <h1 className="text-lg font-semibold tracking-tight">{following ? t("feed.followingTitle") : currentCategory ? pickText(currentCategory.name, locale) : t("feed.title")}</h1>
          <p className="text-xs text-muted-foreground">
            {following
              ? t("feed.followingHint")
              : currentCategory
                ? pickText(currentCategory.description, locale)
                : t("feed.hint", { posts: format.number(home.stats.posts), solved: format.number(home.stats.solved) })}
          </p>
        </div>

        <SearchBar
          value={search}
          onValueChange={setSearch}
          placeholder={t("feed.search")}
          tabs={tabs}
          tab={sort}
          onTabChange={(value) => setParam("sort", value === "active" ? null : value)}
          pending={posts.isFetching && !posts.isFetchingNextPage}
          chips={[
            ...(currentCategory ? [{ key: "category", label: t("feed.category"), value: pickText(currentCategory.name, locale) ?? currentCategory.key }] : []),
            ...(currentTag ? [{ key: "tag", label: t("feed.tag"), value: pickText(currentTag.name, locale) ?? currentTag.key }] : []),
          ]}
          onClearChip={(key) => setParam(key, null)}
          onClearAll={() => {
            setSearch("");
            router.replace(following ? `${pathname}?feed=following` : pathname, { scroll: false });
          }}
          countLabel={posts.data ? t("feed.count", { count: total }) : undefined}
        />

        {home.tags.length > 0 && !following && (
          <div className="flex flex-wrap gap-1.5">
            {home.tags.map((row) => (
              <button
                key={row.key}
                type="button"
                onClick={() => setParam("tag", row.key === tag ? null : row.key)}
                aria-pressed={row.key === tag}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  row.key === tag ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40 hover:text-primary",
                )}
              >
                #{pickText(row.name, locale)}
              </button>
            ))}
          </div>
        )}

        {plain && home.pinned.length > 0 && (
          <ul className="space-y-3" aria-label={t("feed.pinned")}>
            {home.pinned.map((post) => (
              <PostCard key={post._id} post={post} compact />
            ))}
          </ul>
        )}

        {posts.isPending ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-40 rounded-2xl" />
            ))}
          </div>
        ) : posts.error ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-12 text-center">
            <p className="text-sm text-muted-foreground">{t("loadError")}</p>
            <Button variant="outline" size="sm" onClick={() => posts.refetch()}>
              {t("retry")}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyFeed kind={following ? "following" : plain ? "empty" : "filtered"} canWrite={home.access === "write" && !banned} category={category} />
        ) : (
          <>
            <ul className={cn("space-y-3", posts.isPlaceholderData && "opacity-60")}>
              {items
                .filter((post) => !(plain && pinnedIds.has(post._id)))
                .map((post) => (
                  <PostCard key={post._id} post={post} />
                ))}
            </ul>
            {posts.hasNextPage && (
              <div className="flex justify-center pt-2">
                <Button variant="outline" onClick={() => posts.fetchNextPage()} disabled={posts.isFetchingNextPage}>
                  {t("feed.more")}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </CommunityLayout>
  );
}

function EmptyFeed({ kind, canWrite, category }: { kind: "following" | "empty" | "filtered"; canWrite: boolean; category: string | null }) {
  const t = useTranslations("community.empty");
  const Icon = kind === "following" ? IconUserSearch : kind === "filtered" ? IconSearch : IconMessages;
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
      <Icon className="size-9 text-icon" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-medium">{t(`${kind}Title`)}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{t(`${kind}Hint`)}</p>
      </div>
      {kind === "empty" && canWrite && (
        <Button nativeButton={false} render={<Link href={category ? `/community/new?category=${category}` : "/community/new"} />} size="sm">
          {t("ask")}
        </Button>
      )}
    </div>
  );
}
