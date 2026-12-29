"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";
import { IconBook2, IconCheck, IconChevronDown } from "@easy-edu/icons";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";

import type { Instructor } from "../../../_hooks/use-instructors";
import { InstructorFace } from "../../instructors/instructor-face";

type CourseRow = { _id: string; title: string; instructors?: string[] | null };

export function CoursePicker({
  id,
  value,
  courses,
  instructors,
  onChange,
}: {
  id?: string;
  value: string;
  courses: CourseRow[];
  instructors: Instructor[];
  onChange: (course: string) => void;
}) {
  const t = useTranslations("schedule.board.entry");
  const teacherOf = (course: CourseRow | undefined) =>
    course?.instructors?.length ? (instructors.find((row) => row._id === course.instructors![0]) ?? null) : null;
  const selected = courses.find((row) => row._id === value);
  const teacher = teacherOf(selected);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id={id}
        className={cn(
          "flex h-11 w-full items-center gap-2.5 rounded-lg border bg-background px-3 text-start text-sm transition-colors",
          "hover:border-primary/40 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 focus-visible:outline-none data-popup-open:border-primary",
        )}
      >
        <IconBook2 className={cn("size-4 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />
        <span className={cn("min-w-0 flex-1 truncate", selected ? "font-medium" : "text-muted-foreground")}>
          {selected?.title ?? t("noCourse")}
        </span>
        {selected ? <TeacherChip teacher={teacher} missing={t("noTeacherShort")} /> : null}
        <IconChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-80 p-1.5">
        <DropdownMenuItem className="gap-2.5 rounded-md px-2.5 py-2" onClick={() => onChange("")}>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{t("noCourse")}</span>
          {!value ? <IconCheck className="size-4 text-primary" /> : null}
        </DropdownMenuItem>
        {courses.length ? <DropdownMenuSeparator /> : null}
        {courses.map((course) => {
          const on = course._id === value;
          return (
            <DropdownMenuItem
              key={course._id}
              className={cn("gap-2.5 rounded-md px-2.5 py-2", on && "bg-primary/5")}
              onClick={() => onChange(course._id)}
            >
              <span className={cn("min-w-0 flex-1 truncate", on && "font-semibold text-primary")}>{course.title}</span>
              <TeacherChip teacher={teacherOf(course)} missing={t("noTeacherShort")} />
              <IconCheck className={cn("size-4 text-primary", !on && "invisible")} />
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TeacherChip({ teacher, missing }: { teacher: Instructor | null; missing: string }) {
  if (!teacher) {
    return <span className="shrink-0 rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground">{missing}</span>;
  }
  return (
    <span className="inline-flex max-w-[45%] shrink-0 items-center gap-1.5 rounded-full bg-muted py-0.5 ps-0.5 pe-2.5 text-xs text-muted-foreground">
      <InstructorFace name={teacher.name} photoUrl={teacher.photoUrl} className="size-5 text-[10px]" />
      <span className="truncate font-medium text-foreground/80">{teacher.name}</span>
    </span>
  );
}
