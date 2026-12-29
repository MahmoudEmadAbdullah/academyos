"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconCheck, IconSchool } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { Course } from "@/lib/types/platforms";
import { platformHref } from "@/lib/utils/platform-path";

export const COURSE_DRAG_TYPE = "application/x-academyos-courses";

export function CourseCard({
  course,
  category,
  selected,
  onSelect,
  selecting,
  drag,
}: {
  course: Course;
  category?: { text: string; more: number } | null;
  selected?: boolean;
  onSelect?: () => void;
  selecting?: boolean;
  drag?: () => string[];
}) {
  const t = useTranslations("courses");
  const date = useDateFormat();
  const { subdomain } = usePlatform();

  const stats = course.stats;
  const missing = stats ? stats.lessons - stats.readyLessons : 0;
  const published = course.status === "PUBLISHED";

  return (
    <div className="group/card relative">
    <Link
      href={platformHref(subdomain, `/courses/${course._id}`)}
      draggable={Boolean(drag)}
      onDragStart={
        drag
          ? (event) => {
              event.dataTransfer.setData(COURSE_DRAG_TYPE, JSON.stringify(drag()));
              event.dataTransfer.effectAllowed = "move";
            }
          : undefined
      }
      className={cn(
        "group flex h-full flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected && "border-primary bg-primary/5 ring-2 ring-primary/30",
      )}
    >
      <div className={cn("flex items-start gap-3", onSelect && "ps-7")}>
        <IconSchool className="size-6 shrink-0 text-icon" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium group-hover:text-primary">{course.title}</p>
          <p className="truncate font-mono text-xs text-muted-foreground" dir="ltr">
            /courses/{course.slug}
          </p>
        </div>
        <Badge variant={published ? "success" : "muted"}>
          {published ? t("published") : t("draft")}
        </Badge>
      </div>

      {category && (
        <p className="flex min-w-0 items-center gap-1.5 text-xs">
          <span className="truncate rounded-full bg-primary/8 px-2 py-0.5 font-medium text-primary">{category.text}</span>
          {category.more > 0 && <span className="shrink-0 text-muted-foreground">+{category.more}</span>}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {stats && stats.lessons > 0 ? (
          <span className="inline-flex items-center gap-1">
            {missing > 0 && <IconAlertCircle className="size-3.5 text-warning" />}
            {t("lessonsReady", { ready: stats.readyLessons, total: stats.lessons })}
          </span>
        ) : (
          <span>{t("noLessons")}</span>
        )}
        <span className="ms-auto">{t("updated", { date: date.short(course.updatedAt ?? null) })}</span>
      </div>
    </Link>
    {onSelect && (
      <button
        type="button"
        role="checkbox"
        aria-checked={Boolean(selected)}
        aria-label={t("select", { title: course.title })}
        onClick={onSelect}
        className={cn(
          "absolute top-4 start-4 grid size-5 place-items-center rounded-md border-2 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          selected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40 bg-card hover:border-primary",
          !selected && !selecting && "opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100",
        )}
      >
        {selected && <IconCheck className="size-3.5" aria-hidden="true" />}
      </button>
    )}
    </div>
  );
}
