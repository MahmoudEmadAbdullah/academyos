"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconAward, IconClockHour4, IconEye, IconEyeOff, IconMessageStar, IconSchool } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { SearchBar, type SearchTab } from "@/components/custom/search-bar";
import { Stars } from "@/components/custom/star-rating";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { initialsOf } from "@academyos/frontend-shared/lib/utils/format";

import { usePlatformCourses } from "../../_hooks/use-platform-courses";
import {
  COURSE_REVIEW_STATUSES,
  type CourseReview,
  type CourseReviewStatus,
  type CourseReviewsPage,
  useCourseReviews,
  useModerateCourseReview,
} from "../../_hooks/use-course-reviews";

const PAGE_SIZE = 10;

const STATUS_ICON = { PENDING: IconClockHour4, APPROVED: IconEye, HIDDEN: IconEyeOff } as const;

export function ReviewsView() {
  const t = useTranslations("courseReviews");
  const { can } = usePlatform();
  const editable = can("PLATFORM_REVIEWS_MODERATE");
  const courses = usePlatformCourses({ limit: 100 });

  const [status, setStatus] = useState<CourseReviewStatus>("PENDING");
  const [course, setCourse] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const reviews = useCourseReviews({ status, course: course || null, search, page });
  const moderate = useModerateCourseReview();

  const counts = reviews.data?.counts;
  const tabs = useMemo<SearchTab<CourseReviewStatus>[]>(
    () =>
      COURSE_REVIEW_STATUSES.map((value) => ({
        value,
        label: t(`status.${value}`),
        count: counts ? counts[value.toLowerCase() as keyof typeof counts] : undefined,
      })),
    [t, counts],
  );

  const choose = (next: CourseReviewStatus) => {
    setStatus(next);
    setPage(1);
  };
  const filtering = Boolean(search.trim() || course);

  return (
    <div className="space-y-5">
      {reviews.data ? (
        <Summary data={reviews.data} status={status} onChoose={choose} />
      ) : reviews.isPending ? (
        <Skeleton className="h-44 rounded-2xl" />
      ) : null}

      <SearchBar
        value={search}
        onValueChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder={t("searchPlaceholder")}
        tabs={tabs}
        tab={status}
        onTabChange={choose}
        pending={reviews.isFetching}
        actions={
          <NativeSelect
            aria-label={t("course")}
            value={course}
            className="h-9 w-full sm:w-60"
            onChange={(event) => {
              setCourse(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("allCourses")}</option>
            {courses.data?.data.map((row) => (
              <option key={row._id} value={row._id}>
                {row.title}
              </option>
            ))}
          </NativeSelect>
        }
      />

      {moderate.error && <p className="text-sm text-destructive">{moderate.error.message}</p>}

      {reviews.isPending ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : reviews.error || !reviews.data ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border py-12 text-center">
          <p className="text-sm text-muted-foreground">{t("loadError")}</p>
          <Button variant="outline" size="sm" onClick={() => reviews.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : reviews.data.reviews.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconMessageStar className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{filtering ? t("emptyFilteredTitle") : t(`empty.${status}`)}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{filtering ? t("emptyFilteredHint") : t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <>
          <ul className={cn("grid grid-cols-1 gap-3 lg:grid-cols-2", reviews.isPlaceholderData && "opacity-60")}>
            {reviews.data.reviews.map((review) => (
              <ReviewCard
                key={review._id}
                review={review}
                editable={editable}
                busy={moderate.isPending && moderate.variables?.id === review._id ? moderate.variables.status : null}
                onModerate={(next) => moderate.mutate({ id: review._id, status: next })}
              />
            ))}
          </ul>
          <DataPager
            pagination={{
              page: reviews.data.page,
              limit: PAGE_SIZE,
              totalPages: reviews.data.pages,
              totalItems: reviews.data.total,
              hasPrev: reviews.data.page > 1,
              hasNext: reviews.data.page < reviews.data.pages,
            }}
            onPageChange={setPage}
            pageSizeOptions={[PAGE_SIZE]}
          />
        </>
      )}
    </div>
  );
}

function Summary({ data, status, onChoose }: { data: CourseReviewsPage; status: CourseReviewStatus; onChoose: (status: CourseReviewStatus) => void }) {
  const t = useTranslations("courseReviews");
  const { rating, counts } = data;
  const max = Math.max(1, ...rating.breakdown);

  return (
    <section className="grid grid-cols-1 overflow-hidden rounded-2xl border bg-card lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,17rem)]">
      <div className="relative flex flex-col justify-center gap-2 border-b bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent p-6 lg:border-b-0 lg:border-e">
        <p className="text-sm text-muted-foreground">{t("summary.average")}</p>
        {rating.average !== null ? (
          <>
            <p className="flex items-baseline gap-1.5">
              <span className="text-5xl font-semibold tracking-tight tabular-nums">{rating.average.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground tabular-nums">/ 5</span>
            </p>
            <Stars value={rating.average} className="text-lg" />
            <p className="text-xs text-muted-foreground">{t("summary.count", { count: rating.count })}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("summary.none")}</p>
        )}
      </div>

      <div className="flex flex-col justify-center gap-2.5 border-b p-6 lg:border-b-0 lg:border-e">
        {[5, 4, 3, 2, 1].map((star) => {
          const value = rating.breakdown[star - 1] ?? 0;
          return (
            <div key={star} className="flex items-center gap-3 text-sm">
              <span className="w-14 shrink-0 text-muted-foreground">{t("summary.stars", { count: star })}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-star transition-[width] duration-500" style={{ width: `${(value / max) * 100}%` }} />
              </span>
              <span className="w-8 shrink-0 text-end text-xs text-muted-foreground tabular-nums">{value}</span>
            </div>
          );
        })}
      </div>

      <div className="grid gap-2 p-4">
        {COURSE_REVIEW_STATUSES.map((value) => {
          const Icon = STATUS_ICON[value];
          const count = counts[value.toLowerCase() as keyof typeof counts];
          const waiting = value === "PENDING" && count > 0;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => onChoose(value)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-start transition-colors hover:border-primary/40",
                status === value && "border-primary/50 bg-primary/[0.05]",
                waiting && status !== value && "border-warning/40 bg-warning/[0.05]",
              )}
            >
              <span className="flex items-center gap-2.5 text-sm">
                <Icon className={cn("size-6", waiting ? "text-warning" : "text-icon")} aria-hidden="true" />
                {t(`status.${value}`)}
              </span>
              <span className="text-lg font-semibold tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ReviewCard({
  review,
  editable,
  busy,
  onModerate,
}: {
  review: CourseReview;
  editable: boolean;
  busy: CourseReviewStatus | null;
  onModerate: (status: CourseReviewStatus) => void;
}) {
  const t = useTranslations("courseReviews");
  const date = useDateFormat();
  const name = review.student?.name ?? t("noName");

  return (
    <li
      className={cn(
        "group relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md",
        review.status === "PENDING" && "border-warning/30",
        review.status === "HIDDEN" && "bg-muted/30",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 start-0 w-1",
          review.status === "PENDING" ? "bg-warning" : review.status === "APPROVED" ? "bg-success" : "bg-muted-foreground/30",
        )}
      />

      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{initialsOf(name)}</span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="truncate font-semibold">{name}</span>
            {review.student?.phone && (
              <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                {review.student.phone}
              </span>
            )}
          </p>
          {review.course && (
            <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <IconSchool className="size-3.5 shrink-0" aria-hidden="true" />
              {review.course.title}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Stars value={review.rating} className="text-base" />
          <span className="sr-only">{t("ratingLabel", { count: review.rating })}</span>
          <time dateTime={review.updatedAt} className="text-xs text-muted-foreground">
            {date.long(review.updatedAt)}
          </time>
        </div>
      </div>

      {review.comment ? (
        <blockquote className="relative rounded-xl bg-muted/40 px-4 py-3 text-sm leading-7 whitespace-pre-line">{review.comment}</blockquote>
      ) : (
        <p className="rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">{t("noComment")}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        {review.completed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
            <IconAward className="size-3.5" aria-hidden="true" />
            {t("completed")}
          </span>
        )}
        {review.status !== "PENDING" && review.moderatedAt && (
          <span className="text-xs text-muted-foreground">{t(`decided.${review.status}`, { date: date.short(review.moderatedAt) })}</span>
        )}
        {editable && (
          <div className="ms-auto flex gap-2">
            {review.status !== "APPROVED" && (
              <Button size="sm" disabled={busy !== null} onClick={() => onModerate("APPROVED")}>
                {busy === "APPROVED" ? <Spinner data-icon="inline-start" /> : <IconEye data-icon="inline-start" />}
                {t("approve")}
              </Button>
            )}
            {review.status !== "HIDDEN" && (
              <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => onModerate("HIDDEN")}>
                {busy === "HIDDEN" ? <Spinner data-icon="inline-start" /> : <IconEyeOff data-icon="inline-start" />}
                {t("hide")}
              </Button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
