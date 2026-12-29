"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconListCheck, IconSearch, IconSchool } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { usePickerCourses, type PickerCourse } from "../../_hooks/use-pickers";

export function CoursesPickerDialog({
  open,
  value,
  max,
  onClose,
  onSave,
}: {
  open: boolean;
  value: string[];
  max: number;
  onClose: () => void;
  onSave: (ids: string[]) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-2xl">
        {open && <PickerBody initial={value} max={max} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({ initial, max, onSave }: { initial: string[]; max: number; onSave: (ids: string[]) => void }) {
  const t = useTranslations("theme.picker");
  const [selected, setSelected] = useState<string[]>(initial);
  const [tab, setTab] = useState<"all" | "selected">("all");
  const [search, setSearch] = useState("");
  const [pages, setPages] = useState(1);
  const deferred = useDeferredValue(search.trim());
  const anchor = useRef<number | null>(null);

  const [pinned] = useState(initial);
  const query = usePickerCourses({ search: deferred, pages, pinned });

  const known = useMemo(() => {
    const map = new Map<string, PickerCourse>();
    for (const course of query.data?.courses ?? []) map.set(course._id, course);
    return map;
  }, [query.data]);

  const rows =
    tab === "all"
      ? (query.data?.courses ?? [])
      : selected.map((id) => known.get(id)).filter((course): course is PickerCourse => Boolean(course));
  const chosen = new Set(selected);
  const full = selected.length >= max;
  const allChecked = rows.length > 0 && rows.every((row) => chosen.has(row._id));

  const toggle = (index: number, shift: boolean) => {
    const row = rows[index];
    const on = !chosen.has(row._id);
    const range =
      shift && anchor.current !== null
        ? rows.slice(Math.min(anchor.current, index), Math.max(anchor.current, index) + 1)
        : [row];
    anchor.current = index;
    setSelected((current) => {
      if (!on) return current.filter((id) => !range.some((item) => item._id === id));
      const next = [...current];
      for (const item of range) if (!next.includes(item._id) && next.length < max) next.push(item._id);
      return next;
    });
  };

  const toggleAll = () =>
    setSelected((current) => {
      if (allChecked) return current.filter((id) => !rows.some((row) => row._id === id));
      const next = [...current];
      for (const row of rows) if (!next.includes(row._id) && next.length < max) next.push(row._id);
      return next;
    });

  return (
    <>
      <DialogHeader className="border-b px-6 py-5">
        <DialogTitle className="text-lg">{t("coursesTitle")}</DialogTitle>
      </DialogHeader>

      <div className="space-y-3 px-6 pt-4">
        <div className="relative">
          <IconSearch className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
          <Input
            value={search}
            autoFocus
            placeholder={t("search")}
            className="h-10 ps-9"
            onChange={(event) => {
              setSearch(event.target.value);
              setPages(1);
              setTab("all");
            }}
          />
          {query.isFetching && <Spinner className="absolute inset-y-0 end-3 my-auto size-4 text-muted-foreground" />}
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "selected"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                tab === key ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {key === "selected" && <IconListCheck className="size-4" />}
              {t(key === "all" ? "tabAll" : "tabSelected", { count: selected.length })}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 max-h-[52vh] min-h-[260px] overflow-y-auto px-6 pb-3">
        {query.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="grid place-items-center gap-2 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <IconSchool className="size-6" />
            </span>
            <p className="text-sm text-muted-foreground">{t(tab === "selected" ? "noneSelected" : deferred ? "noMatch" : "noCourses")}</p>
          </div>
        ) : (
          <ul className="space-y-1">
            <li>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted/50">
                <Checkbox checked={allChecked} onCheckedChange={toggleAll} />
                {t("selectAll", { count: rows.length })}
              </label>
            </li>
            {rows.map((course, index) => {
              const on = chosen.has(course._id);
              const draft = course.status === "DRAFT";
              return (
                <li key={course._id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={!on && full}
                    onClick={(event) => toggle(index, event.shiftKey)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors select-none",
                      on ? "bg-primary/[0.06] ring-1 ring-primary/25" : "hover:bg-muted/60",
                      !on && full && "opacity-50",
                    )}
                  >
                    <Checkbox checked={on} tabIndex={-1} className="pointer-events-none" />
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/80 to-primary text-sm font-bold text-primary-foreground">
                      {course.title.trim().charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{course.title}</span>
                      <span dir="ltr" className="block truncate text-xs text-muted-foreground rtl:text-end">
                        /{course.slug}
                      </span>
                    </span>
                    {draft ? (
                      <Badge variant="warning" title={t("draftHint")}>
                        {t("draft")}
                      </Badge>
                    ) : (
                      <span className="shrink-0 text-xs text-muted-foreground">{t("lessons", { count: course.stats.lessons })}</span>
                    )}
                  </button>
                </li>
              );
            })}
            {tab === "all" && query.data?.hasNext && (
              <li className="pt-1">
                <Button variant="ghost" size="sm" className="w-full" disabled={query.isFetching} onClick={() => setPages((count) => count + 1)}>
                  {t("loadMore")}
                </Button>
              </li>
            )}
          </ul>
        )}
      </div>

      <DialogFooter className="items-center border-t px-6 py-4 sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {t("footerHint", { count: selected.length, max })}
        </p>
        <div className="flex gap-2">
          <DialogClose render={<Button variant="ghost" />}>{t("cancel")}</DialogClose>
          <Button onClick={() => onSave(selected)}>{t("save")}</Button>
        </div>
      </DialogFooter>
    </>
  );
}
