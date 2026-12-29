"use client";

import Link from "next/link";
import {
  IconSchool as GraduationCap,
  IconPlus as Plus,
  IconAlertCircle as AlertCircle,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { IconBadge } from "@/components/custom/icon-badge";
import { useMyPlatforms } from "@/hooks/platforms/use-my-platforms";
import { NEW_PLATFORM_ROUTE } from "@/lib/constants/auth.constant";

import { PlatformCard } from "./platform-card";

export function PlatformsView() {
  const t = useTranslations("platforms");
  const platforms = useMyPlatforms();

  if (platforms.isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-96 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (platforms.isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertDescription className="flex items-center justify-between gap-3">
          <span>{t("loadError")}</span>
          <button
            type="button"
            onClick={() => platforms.refetch()}
            className="font-medium underline-offset-2 hover:underline"
          >
            {t("retry")}
          </button>
        </AlertDescription>
      </Alert>
    );
  }

  const list = platforms.data ?? [];

  if (list.length === 0) {
    return (
      <Card>
        <CardContent
          data-moment="call"
          className="flex flex-col items-center gap-4 p-10 text-center"
        >
          <IconBadge icon={GraduationCap} tone="accent" size="lg" />
          <div className="space-y-1">
            <h2 className="font-semibold">{t("firstPlatformTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("firstPlatformHint")}
            </p>
          </div>
          <Button size="lg" nativeButton={false} render={<Link href={NEW_PLATFORM_ROUTE} />}>
            <Plus className="size-4" />
            {t("newPlatform")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((platform) => (
        <PlatformCard key={platform._id} platform={platform} />
      ))}

      <Link
        href={NEW_PLATFORM_ROUTE}
        className="group flex min-h-96 flex-col items-center justify-center gap-3 rounded-2xl border-[1.5px] border-dashed border-border text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
          <Plus className="size-5" />
        </span>
        <span className="text-sm font-semibold text-foreground">{t("newPlatform")}</span>
        <span className="px-6 text-center text-xs">{t("newPlatformTileHint")}</span>
      </Link>
    </div>
  );
}
