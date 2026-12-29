"use client";

import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { DataPager, type PageInfo } from "@academyos/frontend-shared/components/custom/data-pager";
import type { Media } from "@/lib/types/platforms";

import { MediaCard } from "./media-card";

export function MediaGrid({
  items,
  pagination,
  isPending,
  isFetching,
  error,
  onRetry,
  onPageChange,
  onPageSizeChange,
  onOpen,
  onDelete,
  editable,
  deleting,
  emptyState,
  skeletonTiles = 8,
}: {
  items: Media[];
  pagination?: PageInfo;
  isPending: boolean;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onOpen: (item: Media) => void;
  onDelete: (item: Media) => void;
  editable: boolean;
  deleting: boolean;
  emptyState: React.ReactNode;
  skeletonTiles?: number;
}) {
  const t = useTranslations("media");
  const tc = useTranslations("common");

  const grid = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";

  if (isPending) {
    return (
      <div className={grid}>
        {Array.from({ length: skeletonTiles }).map((_, index) => (
          <Skeleton key={index} className="aspect-[4/5] rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <IconAlertCircle />
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>{t("loadError")}</span>
          <Button size="sm" variant="outline" className="ms-auto" onClick={onRetry}>
            {tc("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (items.length === 0) return <>{emptyState}</>;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ul
        aria-busy={isFetching || undefined}
        className={cn(grid, "transition-opacity", isFetching && "opacity-60")}
      >
        {items.map((item) => (
          <li key={item._id}>
            <MediaCard
              item={item}
              editable={editable}
              deleting={deleting}
              onOpen={() => onOpen(item)}
              onDelete={() => onDelete(item)}
            />
          </li>
        ))}
      </ul>

      {pagination && (
        <DataPager
          pagination={pagination}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          pageSizeOptions={[12, 24, 48]}
        />
      )}
    </div>
  );
}
