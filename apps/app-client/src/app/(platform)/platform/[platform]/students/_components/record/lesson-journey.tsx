"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "cn";
import { IconCheck } from "@easy-edu/icons";

import type { StudentRecord } from "../../_hooks/use-student-record";

type Lesson = StudentRecord["courses"][number]["lessons"][number];
type Stage = "done" | "current" | "started" | "locked";

function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="currentColor" d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
    </svg>
  );
}

const ROW_HEIGHT = 128;
const NODE = 52;

function starsOf(lesson: Lesson): number {
  if (lesson.coverage === null) return lesson.completed ? 3 : 0;
  if (lesson.coverage >= 0.95 || (lesson.completed && lesson.coverage >= 0.67)) return 3;
  if (lesson.coverage >= 0.67) return 2;
  if (lesson.coverage >= 0.34 || lesson.completed) return 1;
  return 0;
}

export function LessonJourney({ lessons }: { lessons: Lesson[] }) {
  const t = useTranslations("studentRecord.journey");
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(5);
  const rtl = useLocale() === "ar";

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setFit(entry.contentRect.width < 420 ? 3 : entry.contentRect.width < 640 ? 4 : 5));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const columns = Math.max(1, Math.min(fit, lessons.length));
  const currentIndex = lessons.findIndex((lesson) => !lesson.completed);
  const stage = (lesson: Lesson, index: number): Stage =>
    lesson.completed ? "done" : index === currentIndex ? "current" : lesson.opened ? "started" : "locked";

  const points = lessons.map((_, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const step = 100 / columns;
    const fromStart = step * col + step / 2;
    const x = (row % 2 === 0) === rtl ? 100 - fromStart : fromStart;
    return { x, y: row * ROW_HEIGHT + NODE / 2 + 26 };
  });
  const height = Math.max(1, Math.ceil(lessons.length / columns)) * ROW_HEIGHT - 28;

  const segments = points.slice(1).map((point, index) => {
    const from = points[index];
    const sameRow = Math.abs(from.y - point.y) < 1;
    const d = sameRow
      ? `M ${from.x} ${from.y} L ${point.x} ${point.y}`
      : `M ${from.x} ${from.y} C ${from.x + (from.x > 50 ? 9 : -9)} ${from.y}, ${point.x + (point.x > 50 ? 9 : -9)} ${point.y}, ${point.x} ${point.y}`;
    return { d, done: lessons[index + 1].completed && lessons[index].completed };
  });

  return (
    <div ref={box} className="relative w-full" style={{ height }}>
      <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {segments.map((segment, index) => (
          <path
            key={index}
            d={segment.d}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            className={segment.done ? "stroke-primary" : "stroke-border"}
            strokeWidth={segment.done ? 6 : 4}
            strokeDasharray={segment.done ? undefined : "2 10"}
          />
        ))}
      </svg>

      <ol className="contents">
        {lessons.map((lesson, index) => {
          const state = stage(lesson, index);
          const stars = starsOf(lesson);
          const point = points[index];
          return (
            <li
              key={lesson.lesson}
              className="absolute flex w-24 -translate-x-1/2 flex-col items-center gap-1"
              style={{ left: `${point.x}%`, top: point.y - NODE / 2 - 22 }}
              title={`${index + 1}. ${lesson.title}${lesson.coverage !== null ? ` — ${t("watched", { percent: Math.round(lesson.coverage * 100) })}` : ""}`}
            >
              <span className="flex h-4 items-end gap-0.5" aria-label={t("stars", { count: stars })}>
                {[0, 1, 2].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      "size-3.5 transition-colors",
                      star === 1 && "-translate-y-1",
                      star < stars ? "text-warning" : state === "locked" ? "text-transparent" : "text-muted-foreground/25",
                    )}
                  />
                ))}
              </span>

              <span className="relative">
                {state === "current" && <span className="absolute -inset-1.5 animate-ping rounded-full bg-primary/25" aria-hidden="true" />}
                <span
                  className={cn(
                    "relative flex items-center justify-center rounded-full text-base font-semibold tabular-nums shadow-sm transition-transform",
                    state === "done" && "bg-primary text-primary-foreground shadow-primary/30 ring-4 ring-primary/15",
                    state === "current" && "bg-card text-primary ring-4 ring-primary",
                    state === "started" && "bg-card text-primary ring-2 ring-primary/60",
                    state === "locked" && "bg-muted text-muted-foreground ring-1 ring-border",
                  )}
                  style={{ width: NODE, height: NODE }}
                >
                  {lesson.coverage !== null ? (
                    <span className="text-sm" dir="ltr">
                      {Math.round(lesson.coverage * 100)}%
                    </span>
                  ) : lesson.completed ? (
                    <IconCheck className="size-5" aria-label={t("legend.done")} />
                  ) : (
                    "—"
                  )}
                </span>
                {state === "current" && (
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold whitespace-nowrap text-primary-foreground">
                    {t("here")}
                  </span>
                )}
              </span>

              <span className={cn("line-clamp-1 w-full text-center text-xs", state === "locked" ? "text-muted-foreground" : "font-medium")}>
                <span className="text-muted-foreground tabular-nums" dir="ltr">{index + 1}.</span> {lesson.title}
              </span>
              {lesson.homework && (
                <span className={cn("rounded-full px-1.5 text-[10px] font-medium", lesson.completed ? "bg-success/15 text-success" : "bg-warning/15 text-warning")}>
                  {t("homework")}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function JourneyLegend() {
  const t = useTranslations("studentRecord.journey");
  const item = (className: string, label: string) => (
    <span className="flex items-center gap-1.5">
      <span className={cn("inline-block size-3.5 rounded-full", className)} aria-hidden="true" />
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {item("bg-primary", t("legend.done"))}
      {item("bg-card ring-2 ring-primary", t("legend.current"))}
      {item("bg-card ring-1 ring-primary/60", t("legend.started"))}
      {item("bg-muted ring-1 ring-border", t("legend.locked"))}
      <span className="flex items-center gap-1">
        <Star className="size-3.5 text-warning" />
        {t("legend.stars")}
      </span>
    </div>
  );
}
