"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  IconBulb,
  IconHome,
  IconMessageCircleQuestion,
  IconPencil,
  IconRosetteDiscountCheckFilled,
  IconSparkles,
  IconTrophy,
  IconUser,
  IconUsers,
  IconUserCheck,
} from "@easy-edu/icons";
import { cn } from "cn";

import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";

import { canInteract, type CommunityHome, useCommunityTopMembers } from "../_hooks/use-community";
import { COMMUNITY_ROUTE, communityMemberHref, KIND_ICON } from "./community-meta";
import { FollowButton } from "./follow-button";
import { MemberCover } from "./member-cover";
import { ProfileEditDialog } from "./profile-edit-dialog";
import { RenewNotice } from "./renew-notice";

export type CommunitySection = "home" | "following" | "mine" | "profile" | "member" | "post";

export function CommunityLayout({
  home,
  section,
  children,
  aside,
}: {
  home: CommunityHome;
  section: CommunitySection;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1560px]">
      <MobileNav home={home} section={section} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_19.5rem]">
        <aside className="sticky top-[calc(var(--header-height)+1.5rem)] hidden space-y-4 lg:block">
          <MeCard home={home} />
          <CommunityNav home={home} section={section} />
          <CategoriesNav home={home} />
        </aside>
        <main className="min-w-0">{children}</main>
        <aside className="sticky top-[calc(var(--header-height)+1.5rem)] hidden space-y-4 xl:block">
          {aside ?? (
            <>
              <TopMembers />
              <Guidelines />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function MeCard({ home }: { home: CommunityHome }) {
  const t = useTranslations("community.me");
  const format = useFormatter();
  const [editing, setEditing] = useState(false);
  const me = home.me.member;
  if (!me) return null;
  const href = communityMemberHref(me._id);

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <MemberCover seed={me._id} className="h-16" />
      <div className="px-4 pb-4">
        <Link href={href} className="relative z-10 -mt-8 block w-fit rounded-full bg-card ring-4 ring-card">
          <UserAvatar name={me.name} src={me.avatarUrl} className="size-16" />
        </Link>
        <Link href={href} className="mt-2 flex items-center gap-1 font-semibold hover:text-primary">
          <span className="truncate">{me.name}</span>
          {me.staff && <IconRosetteDiscountCheckFilled className="size-4 shrink-0 text-primary" aria-hidden="true" />}
        </Link>
        {me.headline ? (
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{me.headline}</p>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            <IconPencil className="size-3.5" aria-hidden="true" />
            {t("addHeadline")}
          </button>
        )}
      </div>
      <dl className="grid grid-cols-2 border-t text-center">
        {(["followers", "following"] as const).map((key, index) => (
          <Link key={key} href={`${href}?list=${key}`} className={cn("px-3 py-3 transition-colors hover:bg-muted/50", index > 0 && "border-s")}>
            <dd className="text-base font-semibold tabular-nums">{format.number(me.counts[key])}</dd>
            <dt className="text-[0.6875rem] text-muted-foreground">{t(key, { count: me.counts[key] })}</dt>
          </Link>
        ))}
      </dl>
      <div className="grid grid-cols-3 border-t text-center text-[0.6875rem] text-muted-foreground">
        {(["posts", "answers", "accepted"] as const).map((key, index) => (
          <div key={key} className={cn("px-2 py-2.5", index > 0 && "border-s")}>
            <p className="text-sm font-semibold text-foreground tabular-nums">{format.number(me.stats[key])}</p>
            {t(`stats.${key}`, { count: me.stats[key] })}
          </div>
        ))}
      </div>
      {editing && <ProfileEditDialog home={home} open={editing} onClose={() => setEditing(false)} />}
    </section>
  );
}

function CommunityNav({ home, section }: { home: CommunityHome; section: CommunitySection }) {
  const t = useTranslations("community.nav");
  const me = home.me.member;
  const items = [
    { key: "home", href: COMMUNITY_ROUTE, icon: IconHome },
    { key: "following", href: `${COMMUNITY_ROUTE}?feed=following`, icon: IconUserCheck },
    { key: "mine", href: `${COMMUNITY_ROUTE}/mine`, icon: IconMessageCircleQuestion },
    ...(me ? [{ key: "profile", href: communityMemberHref(me._id), icon: IconUser }] : []),
  ] as const;

  return (
    <nav className="rounded-2xl border bg-card p-2" aria-label={t("label")}>
      {items.map((item) => {
        const Icon = item.icon;
        const active = section === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
            )}
          >
            <Icon className={cn("size-5", active ? "text-accent-foreground" : "text-icon")} aria-hidden="true" />
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}

function CategoriesNav({ home }: { home: CommunityHome }) {
  const t = useTranslations("community");
  const locale = useLocale();
  const params = useSearchParams();
  const current = params.get("category");
  return (
    <nav aria-label={t("sidebar.categories")} className="rounded-2xl border bg-card p-2">
      <p className="px-3 pt-1.5 pb-2 text-xs font-medium text-muted-foreground">{t("sidebar.categories")}</p>
      {home.categories.map((row) => {
        const Icon = KIND_ICON[row.kind];
        const active = row.key === current;
        return (
          <Link
            key={row.key}
            href={`${COMMUNITY_ROUTE}?category=${row.key}`}
            aria-current={active ? "page" : undefined}
            title={pickText(row.description, locale)}
            className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors", active ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted")}
          >
            <Icon className="size-[18px] shrink-0 text-icon" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{pickText(row.name, locale)}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{row.posts}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function TopMembers() {
  const t = useTranslations("community.top");
  const format = useFormatter();
  const top = useCommunityTopMembers();

  return (
    <section className="rounded-2xl border bg-card">
      <header className="flex items-center gap-2 border-b px-4 py-3">
        <IconTrophy className="size-[18px] text-icon" aria-hidden="true" />
        <h2 className="text-sm font-semibold">{t("title")}</h2>
      </header>
      {top.isPending ? (
        <div className="space-y-3 p-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-11 rounded-xl" />
          ))}
        </div>
      ) : !top.data?.length ? (
        <p className="px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="divide-y">
          {top.data.map((row, index) => (
            <li key={row.member._id} className="flex items-center gap-3 px-4 py-3">
              <span className={cn("w-4 text-center text-xs font-semibold tabular-nums", index === 0 ? "text-[var(--star)]" : "text-muted-foreground")}>{index + 1}</span>
              <Link href={communityMemberHref(row.member._id)} className="shrink-0">
                <UserAvatar name={row.member.name} src={row.member.avatarUrl} className="size-9" />
              </Link>
              <div className="min-w-0 flex-1 leading-tight">
                <Link href={communityMemberHref(row.member._id)} className="block truncate text-sm font-medium hover:text-primary">
                  {row.member.name}
                </Link>
                <p className="truncate text-[0.6875rem] text-muted-foreground">{row.member.headline ?? t("points", { count: row.points, value: format.number(row.points) })}</p>
              </div>
              <FollowButton member={row.member._id} following={row.following} className="h-7 min-w-0 px-2.5 text-xs" />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function Guidelines() {
  const t = useTranslations("community.guidelines");
  const rules = ["respect", "relevant", "privacy", "noAds"] as const;
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <IconSparkles className="size-[18px] text-icon" aria-hidden="true" />
        {t("title")}
      </p>
      <ul className="mt-3 space-y-2.5">
        {rules.map((rule, index) => (
          <li key={rule} className="flex gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <span className="mt-px font-semibold text-primary tabular-nums">{index + 1}</span>
            {t(rule)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MobileNav({ home, section }: { home: CommunityHome; section: CommunitySection }) {
  const t = useTranslations("community.nav");
  const me = home.me.member;
  const items = [
    { key: "home", href: COMMUNITY_ROUTE },
    { key: "following", href: `${COMMUNITY_ROUTE}?feed=following` },
    { key: "mine", href: `${COMMUNITY_ROUTE}/mine` },
    ...(me ? [{ key: "profile", href: communityMemberHref(me._id) }] : []),
  ] as const;
  return (
    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:hidden">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={section === item.key ? "page" : undefined}
          className={cn(
            "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
            section === item.key ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40",
          )}
        >
          {t(item.key)}
        </Link>
      ))}
    </div>
  );
}

export function StartPostCard({ home }: { home: CommunityHome }) {
  const t = useTranslations("community.start");
  const me = home.me.member;
  const banned = home.me.bannedPermanently || Boolean(home.me.bannedUntil);
  if (home.access !== "write" || banned || !me) return null;
  if (!canInteract(home)) return <RenewNotice home={home} />;
  const has = (key: string) => home.categories.some((row) => row.key === key);
  const quick = [
    { key: "question", category: "getting-started", icon: IconMessageCircleQuestion },
    { key: "story", category: "showcase", icon: IconUsers },
    { key: "idea", category: "feature-requests", icon: IconBulb },
  ].filter((item) => has(item.category));

  return (
    <section className="rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <UserAvatar name={me.name} src={me.avatarUrl} className="size-11" />
        <Link
          href={`${COMMUNITY_ROUTE}/new`}
          className="flex h-11 flex-1 items-center rounded-full border bg-muted/40 px-5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-muted"
        >
          {t("placeholder")}
        </Link>
      </div>
      {quick.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {quick.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.key} href={`${COMMUNITY_ROUTE}/new?category=${item.category}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <Icon className="size-[18px] text-icon" aria-hidden="true" />
                {t(item.key)}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
