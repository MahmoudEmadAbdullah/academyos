"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconExternalLink } from "@easy-edu/icons";

import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useInstructors, useSetCourseInstructors } from "../../_hooks/use-instructors";
import { InstructorFace } from "../../_components/instructors/instructor-face";
import { InstructorSelect } from "../../_components/instructors/instructor-select";

export function CourseInstructors({ courseId, value, editable }: { courseId: string; value: string[]; editable: boolean }) {
  const t = useTranslations("instructors");
  const { subdomain } = usePlatform();
  const instructors = useInstructors();
  const setInstructors = useSetCourseInstructors(courseId);
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const current = optimistic ?? value[0] ?? "";
  const instructor = (instructors.data ?? []).find((row) => row._id === current);

  const commit = (id: string) => {
    if (!id || id === current) return;
    setOptimistic(id);
    setInstructors.mutate([id], { onSettled: () => setOptimistic(null) });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="course-instructor" className="text-sm font-medium">
          {t("courseField")}
        </label>
        <Link
          href={platformHref(subdomain, "/courses/instructors")}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          {t("courseManage")}
          <IconExternalLink className="size-3.5" />
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
        {instructor && <InstructorFace name={instructor.name} photoUrl={instructor.photoUrl} className="size-9 shrink-0 text-xs" />}
        {editable ? (
          <InstructorSelect
            id="course-instructor"
            className="flex-1"
            value={current}
            disabled={setInstructors.isPending}
            onChange={commit}
          />
        ) : (
          <span className="text-sm">{instructor?.name ?? "—"}</span>
        )}
      </div>

      {!current && <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("courseNone")}</p>}
      <p className="text-xs text-muted-foreground">{t("courseFieldHint")}</p>
      {setInstructors.error && <FieldError>{setInstructors.error.message}</FieldError>}
    </div>
  );
}
