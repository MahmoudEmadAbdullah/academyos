"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconAdjustmentsHorizontal,
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconChevronLeft,
  IconDotsVertical,
  IconEye,
  IconEyeOff,
  IconFolder,
  IconFolderPlus,
  IconPencil,
  IconPlus,
  IconSchool,
  IconTrash,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { Course } from "@/lib/types/platforms";
import { platformHref } from "@/lib/utils/platform-path";

import type { CourseCategory } from "../../_hooks/use-categories";
import { COURSE_DRAG_TYPE } from "../_custom/course-card";
import { useFolderTools } from "./folder-tools";

export function readDraggedCourses(event: React.DragEvent): string[] | null {
  if (!event.dataTransfer.types.includes(COURSE_DRAG_TYPE)) return null;
  try {
    const ids = JSON.parse(event.dataTransfer.getData(COURSE_DRAG_TYPE));
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : null;
  } catch {
    return null;
  }
}

export function useDropTarget(onDrop: (ids: string[]) => void) {
  const [over, setOver] = useState(false);
  return {
    over,
    props: {
      onDragOver: (event: React.DragEvent) => {
        if (!event.dataTransfer.types.includes(COURSE_DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: (event: React.DragEvent) => {
        setOver(false);
        const ids = readDraggedCourses(event);
        if (!ids?.length) return;
        event.preventDefault();
        onDrop(ids);
      },
    },
  };
}

export function FolderCard({
  category,
  subfolders: children,
  first,
  last,
  onOpen,
  onDropCourses,
}: {
  category: CourseCategory;
  subfolders: CourseCategory[];
  first: boolean;
  last: boolean;
  onOpen: (id: string) => void;
  onDropCourses: (ids: string[]) => void;
}) {
  const t = useTranslations("coursesDrive");
  const tools = useFolderTools();
  const drop = useDropTarget(onDropCourses);
  const root = !category.parent;

  return (
    <div
      {...(tools.editable ? drop.props : {})}
      className={cn(
        "group/folder relative flex flex-col gap-1 rounded-xl border bg-muted/40 p-3 transition-colors hover:border-primary/40 hover:bg-primary/5",
        category.hidden && "opacity-70",
        drop.over && "border-primary bg-primary/10 ring-2 ring-primary/30",
      )}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpen(category._id)}
          className="flex min-w-0 flex-1 items-center gap-2 text-start outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
        >
          <IconFolder className="size-5 shrink-0 text-icon" aria-hidden="true" />
          <span className="truncate font-medium">{category.name}</span>
        </button>
        {category.hidden && (
          <Badge variant="muted" size="sm" className="relative">
            <IconEyeOff data-icon="inline-start" />
            {t("hidden")}
          </Badge>
        )}
        {tools.editable && <FolderMenu category={category} first={first} last={last} onOpen={onOpen} />}
      </div>

      <p className="text-xs text-muted-foreground">
        {t("folderCount", { count: category.courses, published: category.publishedCourses })}
        {root && children.length > 0 && (
          <>
            {t("sep")}
            {t(`childrenCount.${tools.kind}`, { count: children.length })}
          </>
        )}
      </p>

      {root && children.length > 0 && (
        <div className="relative mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {children.map((child) => (
            <button
              key={child._id}
              type="button"
              onClick={() => onOpen(child._id)}
              className="text-primary hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {child.shortName || child.name}
              <span className="ms-1 tabular-nums text-muted-foreground">{child.courses.toLocaleString()}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FolderMenu({
  category,
  first,
  last,
  onOpen,
}: {
  category: CourseCategory;
  first: boolean;
  last: boolean;
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("coursesDrive");
  const tools = useFolderTools();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("folderMenu", { name: category.name })}
        className="relative grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <IconDotsVertical className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem onClick={() => onOpen(category._id)}>
          <IconFolder />
          {t("open")}
        </DropdownMenuItem>
        {!category.parent && (
          <DropdownMenuItem onClick={() => tools.newFolder(category._id)}>
            <IconFolderPlus />
            {t("addChildIn", { label: tools.labels.two })}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => tools.newCourse(category)}>
          <IconPlus />
          {t("newCourseHere")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => tools.editFolder(category)}>
          <IconPencil />
          {t("edit")}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={first} onClick={() => tools.moveFolder(category, -1)}>
          <IconArrowUp />
          {t("moveBefore")}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={last} onClick={() => tools.moveFolder(category, 1)}>
          <IconArrowDown />
          {t("moveAfter")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => tools.toggleHidden(category)}>
          {category.hidden ? <IconEye /> : <IconEyeOff />}
          {category.hidden ? t("show") : t("hide")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => tools.deleteFolder(category)}>
          <IconTrash />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function NewMenu({ folder, organized }: { folder: CourseCategory | null; organized: boolean }) {
  const t = useTranslations("coursesDrive");
  const tools = useFolderTools();
  const school = tools.data?.settings.preset === "SCHOOL";
  const canAddFolder = !folder || !folder.parent;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button />}>
        <IconPlus data-icon="inline-start" />
        {t("new")}
        <IconChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-60">
        <DropdownMenuItem onClick={() => tools.newCourse(folder)}>
          <IconSchool />
          {folder ? t("newCourseIn", { name: folder.shortName || folder.name }) : t("newCourse")}
        </DropdownMenuItem>
        {tools.data && (
          <>
            <DropdownMenuSeparator />
            {!organized ? (
              <DropdownMenuItem onClick={tools.organize}>
                <IconFolderPlus />
                {t("organize")}
              </DropdownMenuItem>
            ) : (
              canAddFolder && (
                <DropdownMenuItem onClick={() => tools.newFolder(folder?._id ?? null)}>
                  <IconFolderPlus />
                  {folder
                    ? t("addChildTo", { label: tools.labels.two, name: folder.shortName || folder.name })
                    : t("addRoot", { label: tools.labels.one })}
                </DropdownMenuItem>
              )
            )}
            {organized && school && !folder && (
              <DropdownMenuItem onClick={tools.openSchool}>
                <IconSchool />
                {t("addStages")}
              </DropdownMenuItem>
            )}
            {organized && (
              <DropdownMenuItem onClick={tools.openSettings}>
                <IconAdjustmentsHorizontal />
                {t("settings")}
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DrivePath({
  trail,
  siblings,
  onOpen,
  onDropCourses,
}: {
  trail: CourseCategory[];
  siblings: CourseCategory[];
  onOpen: (id: string | null) => void;
  onDropCourses: (ids: string[], target: string | null) => void;
}) {
  const t = useTranslations("coursesDrive");
  const current = trail[trail.length - 1];
  const ancestors = trail.slice(0, -1);

  return (
    <nav aria-label={t("path")} className="flex min-w-0 flex-wrap items-center gap-1 text-lg">
      <PathCrumb label={t("root")} onClick={() => onOpen(null)} onDropCourses={(ids) => onDropCourses(ids, null)} />
      {ancestors.map((item) => (
        <span key={item._id} className="flex items-center gap-1">
          <PathSep />
          <PathCrumb label={item.name} onClick={() => onOpen(item._id)} onDropCourses={(ids) => onDropCourses(ids, item._id)} />
        </span>
      ))}
      {current && (
        <span className="flex min-w-0 items-center gap-1">
          <PathSep />
          {siblings.length > 1 ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="truncate">{current.name}</span>
                <IconChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-52">
                {siblings.map((item) => (
                  <DropdownMenuItem key={item._id} onClick={() => onOpen(item._id)} className={cn(item._id === current._id && "font-semibold text-primary")}>
                    <IconFolder />
                    <span className="flex-1 truncate">{item.name}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{item.courses.toLocaleString()}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span className="truncate px-1.5 font-semibold">{current.name}</span>
          )}
          {current.hidden && (
            <Badge variant="muted" size="sm">
              <IconEyeOff data-icon="inline-start" />
              {t("hidden")}
            </Badge>
          )}
        </span>
      )}
    </nav>
  );
}

function PathSep() {
  return <IconChevronLeft className="size-4 shrink-0 text-muted-foreground/60 ltr:rotate-180" aria-hidden="true" />;
}

function PathCrumb({ label, onClick, onDropCourses }: { label: string; onClick: () => void; onDropCourses: (ids: string[]) => void }) {
  const tools = useFolderTools();
  const drop = useDropTarget(onDropCourses);
  return (
    <button
      type="button"
      onClick={onClick}
      {...(tools.editable ? drop.props : {})}
      className={cn(
        "rounded-md px-1.5 py-0.5 text-muted-foreground outline-none transition-colors hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50",
        drop.over && "bg-primary/10 text-primary ring-2 ring-primary/30",
      )}
    >
      {label}
    </button>
  );
}

export function RecentCourses({ courses, locate }: { courses: Course[]; locate: (course: Course) => string | null }) {
  const t = useTranslations("coursesDrive");
  const date = useDateFormat();
  const { subdomain } = usePlatform();

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium text-muted-foreground">{t("recent")}</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {courses.map((course) => (
          <Link
            key={course._id}
            href={platformHref(subdomain, `/courses/${course._id}`)}
            className="flex min-w-0 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <IconSchool className="size-5 shrink-0 text-icon" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{course.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {[locate(course) ?? t("noFolder"), date.short(course.updatedAt ?? null)].join(t("sep"))}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function NewCourseCard({ folder }: { folder: CourseCategory | null }) {
  const t = useTranslations("coursesDrive");
  const tools = useFolderTools();
  return (
    <button
      type="button"
      onClick={() => tools.newCourse(folder)}
      className="flex min-h-32 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <IconPlus className="size-5" aria-hidden="true" />
      {folder ? t("newCourseInHere", { name: folder.shortName || folder.name }) : t("newCourse")}
    </button>
  );
}

export function SectionTitle({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <h2 className="text-sm font-medium text-muted-foreground">{children}</h2>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
