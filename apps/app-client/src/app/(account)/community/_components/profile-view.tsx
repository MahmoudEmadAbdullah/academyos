"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  IconAlertTriangle,
  IconCalendar,
  IconCheck,
  IconCircleCheckFilled,
  IconExternalLink,
  IconHourglass,
  IconLink,
  IconMessageCircle,
  IconMessages,
  IconPencil,
  IconRosetteDiscountCheckFilled,
  IconStarFilled,
} from "@easy-edu/icons";
import { cn } from "cn";

import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { ApiError } from "@/lib/apis/graphql-client";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";

import {
  type CommunityHome,
  type CommunityProfile,
  useCommunityFollows,
  useCommunityHome,
  useCommunityMemberAnswers,
  useCommunityPosts,
  useCommunityProfile,
} from "../_hooks/use-community";
import { Dot } from "./community-author";
import { CommunityBody } from "./community-body";
import { CommunityGate } from "./community-gate";
import { CommunityLayout } from "./community-layout";
import { COMMUNITY_ROUTE, communityMemberHref, communityPostHref } from "./community-meta";
import { FollowButton } from "./follow-button";
import { LINK_ICON } from "./link-icons";
import { MemberCover } from "./member-cover";
import { PostCard } from "./post-card";
import { ProfileEditDialog } from "./profile-edit-dialog";

export function ProfileView({ id }: { id: string }) {
  const home = useCommunityHome();
  return <CommunityGate query={home}>{(data) => <Profile id={id} home={data} />}</CommunityGate>;
}

function Profile({ id, home }: { id: string; home: CommunityHome }) {
  const t = useTranslations("community.profile");
  const query = useCommunityProfile(id);
  const mine = home.me.member?._id === id;

  if (query.isPending) {
    return (
      <CommunityLayout home={home} section={mine ? "profile" : "member"}>
        <Skeleton className="h-96 rounded-2xl" />
      </CommunityLayout>
    );
  }
  if (query.error || !query.data) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return (
      <CommunityLayout home={home} section="member">
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-16 text-center">
          <p className="font-medium">{missing ? t("missing") : query.error?.message}</p>
          <Button nativeButton={false} render={<Link href={COMMUNITY_ROUTE} />} variant="outline" size="sm">
            {t("back")}
          </Button>
        </div>
      </CommunityLayout>
    );
  }

  return (
    <CommunityLayout home={home} section={query.data.mine ? "profile" : "member"} aside={<ProfileAside profile={query.data} />}>
      <ProfileBody profile={query.data} home={home} />
    </CommunityLayout>
  );
}

function ProfileBody({ profile, home }: { profile: CommunityProfile; home: CommunityHome }) {
  const t = useTranslations("community.profile");
  const format = useFormatter();
  const params = useSearchParams();
  const [tab, setTab] = useState<"posts" | "answers">("posts");
  const [list, setList] = useState<"followers" | "following" | null>(() => {
    const value = params.get("list");
    return value === "followers" || value === "following" ? value : null;
  });
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const member = profile.member;

  const copy = async () => {
    await navigator.clipboard.writeText(window.location.origin + communityMemberHref(member._id)).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border bg-card">
        <MemberCover seed={member._id} className="h-36 sm:h-48" />
        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4 sm:-mt-16">
            <div className="relative z-10 rounded-full bg-card p-1 shadow-sm">
              <UserAvatar name={member.name} src={member.avatarUrl} className="size-28 sm:size-32" />
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <Button variant="ghost" size="sm" onClick={copy}>
                {copied ? <IconCheck className="text-success" /> : <IconLink />}
                {copied ? t("copied") : t("share")}
              </Button>
              {profile.mine ? (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <IconPencil />
                  {t("edit")}
                </Button>
              ) : (
                <FollowButton member={member._id} following={profile.following} size="default" />
              )}
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
              {member.name}
              {member.staff && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  <IconRosetteDiscountCheckFilled className="size-4" aria-hidden="true" />
                  {t("staff")}
                </span>
              )}
              {profile.followsMe && <Badge variant="muted">{t("followsYou")}</Badge>}
            </h1>
            {member.headline ? (
              <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-foreground/80" dir="auto">
                {member.headline}
              </p>
            ) : profile.mine ? (
              <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-primary hover:underline">
                {t("addHeadline")}
              </button>
            ) : null}
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-sm text-muted-foreground">
              {member.platform && (
                <a href={member.platform.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  {member.platform.name}
                  <IconExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
              {profile.joinedAt && (
                <span className="inline-flex items-center gap-1">
                  <IconCalendar className="size-4 text-icon" aria-hidden="true" />
                  {t("joined", { date: format.dateTime(new Date(profile.joinedAt), { month: "long", year: "numeric" }) })}
                </span>
              )}
              {profile.links.map((link) => {
                const Icon = LINK_ICON[link.kind];
                return (
                  <a key={link.url} href={link.url} target="_blank" rel="nofollow ugc noopener noreferrer" aria-label={t(`links.${link.kind}`)} title={link.url} className="text-icon transition-colors hover:text-primary">
                    <Icon className="size-[18px]" />
                  </a>
                );
              })}
            </p>
            <p className="flex flex-wrap items-center gap-3 pt-2 text-sm">
              <button type="button" onClick={() => setList("followers")} className="hover:underline">
                <span className="font-semibold tabular-nums">{format.number(member.counts.followers)}</span>{" "}
                <span className="text-muted-foreground">{t("followers", { count: member.counts.followers })}</span>
              </button>
              <Dot />
              <button type="button" onClick={() => setList("following")} className="hover:underline">
                <span className="font-semibold tabular-nums">{format.number(member.counts.following)}</span>{" "}
                <span className="text-muted-foreground">{t("following", { count: member.counts.following })}</span>
              </button>
            </p>
          </div>

          {profile.mine && profile.pending && <PendingBanner pending={profile.pending} />}
        </div>

        <dl className="grid grid-cols-2 border-t sm:grid-cols-4">
          {[
            { key: "accepted", value: member.stats.accepted, icon: IconCircleCheckFilled, tone: "text-success" },
            { key: "reputation", value: profile.reputation, icon: IconStarFilled, tone: "text-[var(--star)]" },
            { key: "answers", value: member.stats.answers, icon: IconMessageCircle, tone: "text-icon" },
            { key: "posts", value: member.stats.posts, icon: IconMessages, tone: "text-icon" },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={stat.key} className={cn("flex items-center gap-3 px-5 py-4 sm:px-6", index % 2 === 1 && "border-s", index >= 2 && "border-t sm:border-t-0", index === 2 && "sm:border-s")}>
                <Icon className={cn("size-5 shrink-0", stat.tone)} aria-hidden="true" />
                <div>
                  <dd className="text-lg font-semibold leading-none tabular-nums">{format.number(stat.value)}</dd>
                  <dt className="mt-1 text-xs text-muted-foreground">{t(`stats.${stat.key}`, { count: stat.value })}</dt>
                </div>
              </div>
            );
          })}
        </dl>
      </section>

      <div className="flex gap-1 rounded-xl border bg-card p-1" role="tablist">
        {(["posts", "answers"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn("flex-1 rounded-lg px-3 py-2.5 text-sm transition-colors", tab === value ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {t(`tabs.${value}`)}
          </button>
        ))}
      </div>

      {tab === "posts" ? <MemberPosts member={member._id} name={member.name} /> : <MemberAnswers member={member._id} name={member.name} />}

      {editing && <ProfileEditDialog home={home} profile={profile} open={editing} onClose={() => setEditing(false)} />}
      <FollowsDialog member={member._id} name={member.name} kind={list} onClose={() => setList(null)} />
    </div>
  );
}

function PendingBanner({ pending }: { pending: NonNullable<CommunityProfile["pending"]> }) {
  const t = useTranslations("community.profile.pending");
  const rejected = pending.state === "rejected";
  return (
    <div
      role="status"
      className={cn(
        "mt-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        rejected ? "border-destructive/25 bg-destructive/[0.05]" : "border-primary/20 bg-primary/[0.05]",
      )}
    >
      {rejected ? <IconAlertTriangle className="mt-0.5 size-[18px] shrink-0 text-destructive" /> : <IconHourglass className="mt-0.5 size-[18px] shrink-0 text-primary" />}
      <div>
        <p className="font-medium">{rejected ? t("rejected") : t("waiting")}</p>
        <p className="mt-0.5 text-muted-foreground">{rejected ? t(`reason.${pending.reasonCode ?? "unknown"}`) : t("waitingHint")}</p>
      </div>
    </div>
  );
}

function ProfileAside({ profile }: { profile: CommunityProfile }) {
  const t = useTranslations("community.profile");
  const locale = useLocale();
  return (
    <>
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="text-sm font-semibold">{t("about")}</h2>
        {profile.bio ? <CommunityBody text={profile.bio} className="mt-3 text-sm leading-relaxed" /> : <p className="mt-3 text-sm text-muted-foreground">{profile.mine ? t("aboutEmptyMine") : t("aboutEmpty")}</p>}
      </section>
      {profile.topCategories.length > 0 && (
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-sm font-semibold">{t("activeIn")}</h2>
          <ul className="mt-3 space-y-2">
            {profile.topCategories.map((row) => (
              <li key={row.key}>
                <Link href={`${COMMUNITY_ROUTE}?category=${row.key}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                  <span className="truncate">{pickText(row.name, locale)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{row.posts}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function MemberPosts({ member, name }: { member: string; name: string }) {
  const t = useTranslations("community.profile");
  const posts = useCommunityPosts({ category: null, tag: null, sort: "newest", search: "", author: member });
  const items = posts.data?.pages.flatMap((page) => page.items) ?? [];
  if (posts.isPending) return <Skeleton className="h-40 rounded-2xl" />;
  if (!items.length) return <Empty text={t("noPosts", { name })} />;
  return (
    <>
      <ul className="space-y-3">
        {items.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}
      </ul>
      {posts.hasNextPage && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => posts.fetchNextPage()} disabled={posts.isFetchingNextPage}>
            {t("more")}
          </Button>
        </div>
      )}
    </>
  );
}

function MemberAnswers({ member, name }: { member: string; name: string }) {
  const t = useTranslations("community.profile");
  const format = useFormatter();
  const answers = useCommunityMemberAnswers(member, true);
  const items = answers.data?.pages.flatMap((page) => page.items) ?? [];
  if (answers.isPending) return <Skeleton className="h-40 rounded-2xl" />;
  if (!items.length) return <Empty text={t("noAnswers", { name })} />;
  return (
    <>
      <ul className="space-y-3">
        {items.map((answer) => (
          <li key={answer._id}>
            <Link
              href={`${communityPostHref(answer.post._id)}#answer-${answer._id}`}
              className={cn(
                "block space-y-2 rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] hover:border-primary/30 hover:shadow-sm sm:p-5",
                answer.accepted && "border-success/30",
              )}
            >
              <p className="flex items-start gap-2 text-sm font-semibold leading-snug" dir="auto">
                {answer.accepted ? <IconCircleCheckFilled className="mt-0.5 size-[18px] shrink-0 text-success" /> : <IconMessageCircle className="mt-0.5 size-[18px] shrink-0 text-icon" />}
                {answer.post.title}
              </p>
              <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground" dir="auto">
                {answer.excerpt}
              </p>
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {answer.accepted && <Badge variant="success">{t("acceptedBadge")}</Badge>}
                {answer.official && <Badge>{t("officialBadge")}</Badge>}
                <span className="tabular-nums">{t("votes", { count: answer.score })}</span>
                <Dot />
                <time dateTime={answer.createdAt}>{format.relativeTime(new Date(answer.createdAt))}</time>
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {answers.hasNextPage && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => answers.fetchNextPage()} disabled={answers.isFetchingNextPage}>
            {t("more")}
          </Button>
        </div>
      )}
    </>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
      <IconMessages className="size-9 text-icon" aria-hidden="true" />
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function FollowsDialog({ member, name, kind, onClose }: { member: string; name: string; kind: "followers" | "following" | null; onClose: () => void }) {
  const t = useTranslations("community.profile");
  const follows = useCommunityFollows(member, kind ?? "followers", Boolean(kind));
  const items = follows.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <Dialog open={Boolean(kind)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-4rem)] gap-0 p-0 sm:max-w-md">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>{kind === "following" ? t("followingOf", { name }) : t("followersOf", { name })}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60dvh] overflow-y-auto">
          {follows.isPending ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 rounded-xl" />
              ))}
            </div>
          ) : !items.length ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">{kind === "following" ? t("noFollowing") : t("noFollowers")}</p>
          ) : (
            <ul className="divide-y">
              {items.map((row) => (
                <li key={row.member._id} className="flex items-center gap-3 px-5 py-3">
                  <Link href={communityMemberHref(row.member._id)} onClick={onClose} className="flex min-w-0 flex-1 items-center gap-3">
                    <UserAvatar name={row.member.name} src={row.member.avatarUrl} className="size-10" />
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-sm font-semibold">{row.member.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{row.member.headline ?? row.member.platform?.name ?? ""}</span>
                    </span>
                  </Link>
                  {!row.mine && <FollowButton member={row.member._id} following={row.following} className="h-8" />}
                </li>
              ))}
            </ul>
          )}
          {follows.hasNextPage && (
            <div className="flex justify-center p-3">
              <Button variant="ghost" size="sm" onClick={() => follows.fetchNextPage()} disabled={follows.isFetchingNextPage}>
                {t("more")}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
