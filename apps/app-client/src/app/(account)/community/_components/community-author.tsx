"use client";

import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconRosetteDiscountCheckFilled } from "@easy-edu/icons";
import { cn } from "cn";

import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";

import type { CommunityMember } from "../_hooks/use-community";
import { communityMemberHref } from "./community-meta";

export function CommunityAuthor({
  member,
  at,
  size = "md",
  className,
}: {
  member: CommunityMember | null;
  at?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const t = useTranslations("community");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const name = member?.name ?? t("removedMember");
  const href = member ? communityMemberHref(member._id) : null;

  const avatar = <UserAvatar name={name} src={member?.avatarUrl} className={size === "sm" ? "size-7" : "size-10"} />;

  return (
    <div className={cn("relative z-10 flex min-w-0 items-center gap-2.5", className)}>
      {href ? (
        <Link href={href} className="shrink-0 rounded-full outline-none ring-offset-2 ring-offset-card focus-visible:ring-2 focus-visible:ring-ring">
          {avatar}
        </Link>
      ) : (
        avatar
      )}
      <div className="min-w-0 leading-tight">
        <p className={cn("flex min-w-0 items-center gap-1", size === "sm" ? "text-xs" : "text-sm")}>
          {href ? (
            <Link href={href} className="truncate font-semibold hover:text-primary hover:underline">
              {name}
            </Link>
          ) : (
            <span className="truncate font-semibold">{name}</span>
          )}
          {member?.staff && <IconRosetteDiscountCheckFilled className="size-3.5 shrink-0 text-primary" aria-label={t("staffBadge")} />}
          {size === "sm" && at && (
            <>
              <Dot />
              <time dateTime={at} className="shrink-0 text-muted-foreground">
                {format.relativeTime(new Date(at), now)}
              </time>
            </>
          )}
        </p>
        {size === "md" && (
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {member?.headline ? <span className="truncate">{member.headline}</span> : member?.platform ? <span className="truncate">{member.platform.name}</span> : null}
            {at && (member?.headline || member?.platform) && <Dot />}
            {at && (
              <time dateTime={at} className="shrink-0">
                {format.relativeTime(new Date(at), now)}
              </time>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

export function Dot() {
  return <span aria-hidden="true" className="inline-block size-1 shrink-0 rounded-full bg-current opacity-40" />;
}
