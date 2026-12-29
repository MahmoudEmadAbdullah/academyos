import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { IconPlus } from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { INVITE_ROUTE, NEW_PLATFORM_ROUTE, PENDING_INVITE_COOKIE } from "@/lib/constants/auth.constant";

import { MyInvitations } from "./_components/my-invitations";
import { PlatformsView } from "./_components/platforms-view";

export const metadata: Metadata = {
  title: "منصّاتي",
};

export default async function PlatformsPage() {
  const pending = (await cookies()).get(PENDING_INVITE_COOKIE)?.value;
  if (pending && /^[\w-]{20,200}$/.test(pending)) redirect(`${INVITE_ROUTE}/${pending}`);

  const t = await getTranslations("platforms");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MyInvitations />
          <Button nativeButton={false} render={<Link href={NEW_PLATFORM_ROUTE} />}>
            <IconPlus className="size-4" />
            {t("newPlatform")}
          </Button>
        </div>
      </header>

      <PlatformsView />
    </div>
  );
}
