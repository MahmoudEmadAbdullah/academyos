"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconMessagesFilled } from "@easy-edu/icons";

import { headerIconButton } from "@academyos/frontend-shared/components/layout/header-actions";
import { COMMUNITY_PATH } from "@academyos/constants";

export function CommunityLink() {
  const t = useTranslations("header");
  const pathname = usePathname();
  const active = pathname === COMMUNITY_PATH || pathname.startsWith(`${COMMUNITY_PATH}/`);

  return (
    <Link
      href={COMMUNITY_PATH}
      aria-label={t("community")}
      title={t("community")}
      aria-current={active ? "page" : undefined}
      className={`${headerIconButton} aria-[current=page]:bg-secondary aria-[current=page]:ring-2 aria-[current=page]:ring-primary/20`}
    >
      <IconMessagesFilled className="size-[18px]" />
    </Link>
  );
}
