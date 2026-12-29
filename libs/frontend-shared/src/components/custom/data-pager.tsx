"use client";

import { useTranslations } from "next-intl";
import { NativeSelect } from "../ui/native-select";

export type PageInfo = {
  page: number;
  limit: number;
  totalPages: number;
  totalItems: number;
  hasPrev: boolean;
  hasNext: boolean;
};

export function DataPager({
  pagination,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions,
}: {
  pagination: PageInfo;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions: number[];
}) {
  const t = useTranslations("common");
  const { page, limit, totalPages, totalItems, hasPrev, hasNext } = pagination;

  const from = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, totalItems);

  const step =
    "inline-flex h-10 items-center rounded-lg border bg-background px-4 text-sm font-semibold outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:border-border/60 disabled:bg-muted/40 disabled:font-medium disabled:text-muted-foreground/60";

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1">
      <p className="text-sm text-muted-foreground" data-num>
        {t("range", { from, to, total: totalItems })}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{t("perPage")}</span>
            <NativeSelect
              value={limit}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="h-10 w-auto rounded-lg text-sm"
              data-num
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}

        {totalPages > 1 && (
          <nav aria-label={t("pages")} className="flex items-center gap-2">
            <button type="button" className={step} disabled={!hasPrev} onClick={() => onPageChange(page - 1)}>
              {t("previous")}
            </button>

            <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground/80" dir="ltr" data-num aria-current="page">
              {page} / {totalPages}
            </span>

            <button type="button" className={step} disabled={!hasNext} onClick={() => onPageChange(page + 1)}>
              {t("next")}
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
