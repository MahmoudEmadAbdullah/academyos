"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { usePlatform } from "@/components/providers/components/platform.provider";
import type { Lesson } from "@/lib/types/platforms";

import { LessonFollowUp } from "./lesson-follow-up";
import { LessonHomework } from "./lesson-homework";

type Tab = "content" | "homework" | "followUp";

export function LessonTabs({ lesson, courseId, children }: { lesson: Lesson; courseId: string; children: React.ReactNode }) {
  const t = useTranslations("courses.lessonTabs");
  const { can } = usePlatform();
  const [tab, setTab] = useState<Tab>("content");
  const tabs: Tab[] = ["content", ...(can("PLATFORM_EXAMS_READ") ? (["homework"] as Tab[]) : []), "followUp"];

  return (
    <div className="space-y-4">
      <nav className="flex gap-1 rounded-xl bg-muted/60 p-1" aria-label={t("label")}>
        {tabs.map((key) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? "page" : undefined}
            onClick={() => setTab(key)}
            className={cn(
              "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none",
              tab === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(key)}
          </button>
        ))}
      </nav>
      {tab === "content" ? (
        children
      ) : (
        <div className="rounded-2xl border bg-card p-5">
          {tab === "homework" ? <LessonHomework lesson={lesson} courseId={courseId} /> : <LessonFollowUp lessonId={lesson._id} />}
        </div>
      )}
    </div>
  );
}
