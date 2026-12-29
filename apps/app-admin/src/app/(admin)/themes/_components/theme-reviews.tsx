"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconMessage2, IconStar, IconStarFilled, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { IconBadge } from "@/components/custom/icon-badge";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { type ThemeReview, useThemeActions, useThemeReviews } from "../_hooks/use-themes";

const STARS = [1, 2, 3, 4, 5];

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {STARS.map((star) => (star <= value ? <IconStarFilled key={star} className="size-4 text-star" /> : <IconStar key={star} className="size-4 text-muted-foreground/40" />))}
    </span>
  );
}

export function ThemeReviews({ themeId, average, count, canWrite }: { themeId: string; average: number; count: number; canWrite: boolean }) {
  const t = useTranslations("themes.reviews");
  const format = useFormatter();
  const date = useDateFormat();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const reviews = useThemeReviews(themeId, page);
  const { removeReview } = useThemeActions();
  const data = reviews.data;

  const remove = async (review: ThemeReview) => {
    const ok = await confirm({ title: t("deleteTitle"), description: t("deleteHint", { name: review.platform?.name ?? t("deletedPlatform") }), confirmLabel: t("delete"), destructive: true });
    if (ok) removeReview.mutate(review._id);
  };

  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="text-base font-semibold">{t("title")}</h2>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Stars value={Math.round(average)} />
          <span className="font-semibold tabular-nums text-foreground">{count ? format.number(average, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—"}</span>
          {t("count", { count })}
        </p>
      </div>

      {removeReview.error && (
        <p className="border-b px-5 py-2.5 text-sm text-destructive" role="alert">
          {removeReview.error.message}
        </p>
      )}

      {reviews.isPending ? (
        <div className="space-y-px">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-16 rounded-none" />
          ))}
        </div>
      ) : reviews.isError || !data ? (
        <p className="px-5 py-10 text-center text-sm text-destructive">{reviews.error?.message ?? t("loadError")}</p>
      ) : data.data.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconBadge icon={IconMessage2} size="lg" />
          <p className="font-medium">{t("emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      ) : (
        <div className="grid gap-x-8 lg:grid-cols-[14rem_1fr]">
          <ul className="space-y-1.5 border-b p-5 lg:border-e lg:border-b-0" aria-label={t("distribution")}>
            {[5, 4, 3, 2, 1].map((star) => {
              const value = data.distribution[star - 1] ?? 0;
              return (
                <li key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="w-3 tabular-nums">{star}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="presentation">
                    <span className="block h-full rounded-full bg-star" style={{ width: `${count ? (value / count) * 100 : 0}%` }} />
                  </span>
                  <span className="w-6 text-end tabular-nums">{format.number(value)}</span>
                </li>
              );
            })}
          </ul>

          <div>
            <ul className={cn("divide-y", reviews.isPlaceholderData && "opacity-60 transition-opacity")}>
              {data.data.map((review) => (
                <li key={review._id} className="flex flex-wrap items-start gap-x-5 gap-y-2 px-5 py-3.5">
                  <div className="w-48 shrink-0">
                    {review.platform ? (
                      <Link href={`/platforms/${review.platform._id}`} className="group block rounded outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                        <span className="block truncate text-sm font-medium group-hover:text-primary">{review.platform.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          <LtrText>{review.platform.subdomain}</LtrText>
                        </span>
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">{t("deletedPlatform")}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 basis-64 space-y-1">
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Stars value={review.rating} />
                      <span className="sr-only">{t("stars", { count: review.rating })}</span>
                      {date.long(review.updatedAt)}
                    </p>
                    {review.comment ? (
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed" dir="auto">
                        {review.comment}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">{t("noComment")}</p>
                    )}
                  </div>
                  {canWrite && (
                    <button
                      type="button"
                      disabled={removeReview.isPending}
                      onClick={() => remove(review)}
                      aria-label={t("deleteOf", { name: review.platform?.name ?? t("deletedPlatform") })}
                      title={t("delete")}
                      className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
                    >
                      <IconTrash className="size-5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {data.pagination.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 border-t px-5 py-3">
                <Button variant="outline" size="sm" disabled={!data.pagination.hasPrev} onClick={() => setPage(page - 1)}>
                  {t("previous")}
                </Button>
                <span className="text-xs tabular-nums text-muted-foreground">{t("pageOf", { page: data.pagination.page, total: data.pagination.totalPages })}</span>
                <Button variant="outline" size="sm" disabled={!data.pagination.hasNext} onClick={() => setPage(page + 1)}>
                  {t("next")}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
