"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconMessages } from "@easy-edu/icons";
import type { UseQueryResult } from "@tanstack/react-query";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { ApiError } from "@/lib/apis/graphql-client";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";

import type { CommunityHome } from "../_hooks/use-community";

export function CommunityGate({ query, children }: { query: UseQueryResult<CommunityHome>; children: (home: CommunityHome) => ReactNode }) {
  const t = useTranslations("community");

  if (query.isPending) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-48 rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
          <div className="space-y-3">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-32 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="hidden h-96 rounded-2xl lg:block" />
        </div>
      </div>
    );
  }

  if (query.error || !query.data) {
    const noAccess = query.error instanceof ApiError && query.error.code === "COMMUNITY_NO_ACCESS";
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 py-16 text-center">
        <IconMessages className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{noAccess ? t("gate.title") : t("loadError")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{noAccess ? t("gate.hint") : query.error?.message}</p>
        </div>
        {noAccess ? (
          <Button nativeButton={false} render={<Link href={HOME_ROUTE} />} variant="outline" size="sm">
            {t("gate.platforms")}
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            {t("retry")}
          </Button>
        )}
      </div>
    );
  }

  return <>{children(query.data)}</>;
}
