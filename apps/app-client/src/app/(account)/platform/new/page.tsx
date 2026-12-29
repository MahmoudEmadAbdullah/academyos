import type { Metadata } from "next";
import Link from "next/link";
import { IconChevronRight as ChevronRight } from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";

import { CreatePlatformFlow } from "./_components/create-platform-flow";

export const metadata: Metadata = {
  title: "منصّة جديدة",
};

export default async function NewPlatformPage() {
  const t = await getTranslations("platforms");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-3">
        <Link
          href={HOME_ROUTE}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          <ChevronRight className="size-4 ltr:rotate-180" />
          {t("title")}
        </Link>

        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("newPlatform")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("newPlatformHint")}</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <CreatePlatformFlow />
        </CardContent>
      </Card>
    </div>
  );
}
