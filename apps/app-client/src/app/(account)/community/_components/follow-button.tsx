"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCheck, IconPlus } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";

import { canInteract, useCommunityHome, useFollowCommunityMember } from "../_hooks/use-community";

export function FollowButton({
  member,
  following,
  size = "sm",
  className,
}: {
  member: string;
  following: boolean;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const t = useTranslations("community.follow");
  const follow = useFollowCommunityMember();
  const home = useCommunityHome();
  const locked = Boolean(home.data && !canInteract(home.data));
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const on = optimistic ?? following;

  return (
    <Button
      size={size}
      variant={on ? "outline" : "default"}
      disabled={follow.isPending || (locked && !(optimistic ?? following))}
      title={locked && !(optimistic ?? following) ? t("locked") : undefined}
      aria-pressed={on}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setOptimistic(!on);
        follow.mutate({ member, follow: !on }, { onSettled: () => setOptimistic(null), onError: () => setOptimistic(null) });
      }}
      className={cn("group/follow min-w-24", className)}
    >
      {on ? (
        <>
          <IconCheck className="group-hover/follow:hidden" />
          <span className="group-hover/follow:hidden">{t("following")}</span>
          <span className="hidden group-hover/follow:inline">{t("unfollow")}</span>
        </>
      ) : (
        <>
          <IconPlus />
          {t("follow")}
        </>
      )}
    </Button>
  );
}
