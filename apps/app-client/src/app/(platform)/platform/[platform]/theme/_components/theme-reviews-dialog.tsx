"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertCircle, IconMessage2, IconTrash } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { Theme } from "@/lib/types/platforms";

import { REVIEW_COMMENT_MAX, type ThemeReview, type ThemeReviews, useThemeReviewActions, useThemeReviews } from "../_hooks/use-theme-reviews";
import { StarInput, Stars } from "@/components/custom/star-rating";

export function ThemeReviewsDialog({ theme, onClose }: { theme: Theme | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(theme)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">{theme && <Body key={theme._id} theme={theme} />}</DialogContent>
    </Dialog>
  );
}

function Body({ theme }: { theme: Theme }) {
  const t = useTranslations("theme.reviews");
  const [page, setPage] = useState(1);
  const reviews = useThemeReviews(theme._id, page);
  const data = reviews.data;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">{t("title", { name: theme.name })}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      {reviews.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : reviews.isError || !data ? (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{reviews.error?.message ?? t("loadError")}</AlertDescription>
        </Alert>
      ) : (
        <div className="max-h-[68vh] space-y-5 overflow-y-auto pe-1">
          <Summary rating={data.rating} />
          <MyReview key={data.myReview?.updatedAt ?? "new"} themeId={theme._id} mine={data.myReview} canReview={data.canReview} />

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">{t("others", { count: data.rating.count })}</h3>
            {data.reviews.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-center">
                <IconMessage2 className="size-6 text-icon" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
              </div>
            ) : (
              <ul className={reviews.isPlaceholderData ? "space-y-2.5 opacity-60 transition-opacity" : "space-y-2.5"}>
                {data.reviews.map((review) => (
                  <ReviewRow key={review._id} review={review} />
                ))}
              </ul>
            )}
            {data.pagination.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t("previous")}
                </Button>
                <span className="text-xs tabular-nums text-muted-foreground">{t("pageOf", { page: data.pagination.page, total: data.pagination.totalPages })}</span>
                <Button variant="outline" size="sm" disabled={!data.pagination.hasNext} onClick={() => setPage(page + 1)}>
                  {t("next")}
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function Summary({ rating }: { rating: ThemeReviews["rating"] }) {
  const t = useTranslations("theme.reviews");
  const format = useFormatter();
  return (
    <section className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl border bg-muted/30 p-4">
      <div className="space-y-1 text-center">
        <p className="text-4xl font-semibold tabular-nums tracking-tight">{rating.count ? format.number(rating.average, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—"}</p>
        <Stars value={rating.average} className="text-base" />
        <p className="text-xs text-muted-foreground">{t("count", { count: rating.count })}</p>
      </div>
      <ul className="min-w-44 flex-1 space-y-1.5" aria-label={t("distribution")}>
        {[5, 4, 3, 2, 1].map((star) => {
          const value = rating.distribution[star - 1] ?? 0;
          return (
            <li key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-3 tabular-nums">{star}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="presentation">
                <span className="block h-full rounded-full bg-star" style={{ width: `${rating.count ? (value / rating.count) * 100 : 0}%` }} />
              </span>
              <span className="w-6 text-end tabular-nums">{format.number(value)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MyReview({ themeId, mine, canReview }: { themeId: string; mine: ThemeReview | null; canReview: boolean }) {
  const t = useTranslations("theme.reviews");
  const { save, remove } = useThemeReviewActions();
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const busy = save.isPending || remove.isPending;
  const failure = save.error ?? remove.error;

  if (!canReview && !mine) {
    return <p className="rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">{t("installFirst")}</p>;
  }

  return (
    <section className="space-y-3 rounded-2xl border p-4">
      <h3 className="text-sm font-semibold">{t(mine ? "yours" : "add")}</h3>
      <StarInput value={rating} onChange={setRating} label={t("ratingLabel")} starLabel={(count) => t("stars", { count })} disabled={busy || !canReview} />
      <Textarea
        rows={3}
        value={comment}
        maxLength={REVIEW_COMMENT_MAX}
        disabled={busy || !canReview}
        placeholder={t("commentPlaceholder")}
        aria-label={t("commentLabel")}
        onChange={(event) => setComment(event.target.value)}
      />
      {failure && (
        <p className="text-xs text-destructive" role="alert">
          {failure.message}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs tabular-nums text-muted-foreground" dir="ltr">
          {comment.length}/{REVIEW_COMMENT_MAX}
        </span>
        <div className="flex items-center gap-2">
          {mine && (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => remove.mutate(themeId)}>
              {remove.isPending ? <Spinner /> : <IconTrash />}
              {t("delete")}
            </Button>
          )}
          <Button size="sm" disabled={busy || !canReview || rating < 1} onClick={() => save.mutate({ theme: themeId, rating, comment: comment.trim() })}>
            {save.isPending && <Spinner />}
            {t(mine ? "update" : "submit")}
          </Button>
        </div>
      </div>
    </section>
  );
}

function ReviewRow({ review }: { review: ThemeReview }) {
  const t = useTranslations("theme.reviews");
  const date = useDateFormat();
  return (
    <li className="space-y-1.5 rounded-xl border px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <span className="truncate">{review.platformName || t("unknownPlatform")}</span>
          {review.mine && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-medium text-primary">{t("mine")}</span>}
        </p>
        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
          <Stars value={review.rating} className="text-sm" />
          <span className="sr-only">{t("stars", { count: review.rating })}</span>
          {date.long(review.updatedAt)}
        </span>
      </div>
      {review.comment && (
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground" dir="auto">
          {review.comment}
        </p>
      )}
    </li>
  );
}
