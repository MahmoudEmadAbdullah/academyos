"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconArrowRight, IconExternalLink, IconLayoutList, IconPhoto, IconSettings } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { IconBadge } from "@/components/custom/icon-badge";
import type { Course, Lesson } from "@/lib/types/platforms";

export type EditorTab = "curriculum" | "settings";

export function CourseHero({
  course,
  lessons,
  sections,
  backHref,
  storeHref,
  tab,
  onTab,
  publish,
}: {
  course: Course;
  lessons: Lesson[];
  sections: number;
  backHref: string;
  storeHref: string | null;
  tab: EditorTab;
  onTab: (tab: EditorTab) => void;
  publish: React.ReactNode;
}) {
  const t = useTranslations("courses");
  const e = useTranslations("courses.editor");
  const published = course.status === "PUBLISHED";
  const ready = lessons.filter((lesson) => lesson.ready).length;
  const percent = lessons.length ? Math.round((ready / lessons.length) * 100) : 0;

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <div className={cn("relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border bg-muted sm:w-48", !course.coverUrl && "hidden sm:block")}>
          {course.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={course.coverUrl} alt="" className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center bg-gradient-to-br from-primary/15 via-primary/5 to-transparent">
              <IconBadge icon={IconPhoto} size="lg" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <Link href={backHref} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <IconArrowRight className="size-3.5 ltr:rotate-180" />
            {t("back")}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="min-w-0 truncate text-xl font-semibold tracking-tight sm:text-2xl">{course.title}</h1>
            <Badge variant={published ? "success" : "muted"}>{published ? t("published") : t("draft")}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>{t("sections", { count: sections })}</span>
            <span>{t("lessons", { count: lessons.length })}</span>
            <span>{course.access ? t(`access${course.access}`) : t("accessUnset")}</span>
          </div>
          {lessons.length > 0 && (
            <div className="flex max-w-sm items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div className={cn("h-full rounded-full", ready === lessons.length ? "bg-success" : "bg-primary")} style={{ width: `${percent}%` }} />
              </div>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{e("readyCount", { ready, total: lessons.length })}</span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
          {publish}
          {storeHref && (
            <Button variant="outline" size="sm" nativeButton={false} render={<a href={storeHref} target="_blank" rel="noreferrer" />}>
              <IconExternalLink data-icon="inline-start" />
              {t("viewInStore")}
            </Button>
          )}
        </div>
      </div>

      <nav className="flex gap-1 border-t px-3" aria-label={e("tabsLabel")}>
        {(
          [
            { key: "curriculum", icon: IconLayoutList },
            { key: "settings", icon: IconSettings },
          ] as const
        ).map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? "page" : undefined}
            onClick={() => onTab(key)}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {e(`tabs.${key}`)}
          </button>
        ))}
      </nav>
    </section>
  );
}
