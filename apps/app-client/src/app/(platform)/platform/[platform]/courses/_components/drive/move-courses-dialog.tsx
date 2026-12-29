"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconChevronLeft, IconEyeOff, IconFolder, IconHome } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";

import { type CategoriesData, type CourseCategory, buildTree, useMoveCourses } from "../../_hooks/use-categories";

export function MoveCoursesDialog({
  ids,
  data,
  labels,
  onClose,
  onMoved,
}: {
  ids: string[] | null;
  data: CategoriesData;
  labels: { one: string; two: string };
  onClose: () => void;
  onMoved: () => void;
}) {
  return (
    <Dialog open={ids !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        {ids && <MoveForm key={ids.join(",")} ids={ids} data={data} labels={labels} onMoved={onMoved} />}
      </DialogContent>
    </Dialog>
  );
}

function MoveForm({
  ids,
  data,
  labels,
  onMoved,
}: {
  ids: string[];
  data: CategoriesData;
  labels: { one: string; two: string };
  onMoved: () => void;
}) {
  const t = useTranslations("coursesDrive");
  const move = useMoveCourses();
  const tree = buildTree(data.categories);
  const [browse, setBrowse] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null | undefined>(undefined);

  const stage = browse ? tree.find((node) => node.category._id === browse) : undefined;
  const rows: { category: CourseCategory; children: number }[] = stage
    ? stage.children.map((category) => ({ category, children: 0 }))
    : tree.map((node) => ({ category: node.category, children: node.children.length }));

  const submit = () => {
    if (selected === undefined) return;
    move.mutate({ courses: ids, categories: selected ? [selected] : [] }, { onSuccess: onMoved });
  };

  const rowClass = (on: boolean) =>
    cn(
      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
      on ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted",
    );

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("move.title", { count: ids.length })}</DialogTitle>
        <DialogDescription>{t("move.hint")}</DialogDescription>
      </DialogHeader>

      <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label={t("move.path")}>
        <button type="button" className="text-muted-foreground hover:text-primary" onClick={() => setBrowse(null)}>
          {t("root")}
        </button>
        {stage && (
          <>
            <IconChevronLeft className="size-3.5 text-muted-foreground ltr:rotate-180" aria-hidden="true" />
            <span className="font-medium">{stage.category.name}</span>
          </>
        )}
      </nav>

      <div className="max-h-72 space-y-0.5 overflow-y-auto rounded-xl border p-1.5">
        {!stage && (
          <button type="button" className={rowClass(selected === null)} onClick={() => setSelected(null)}>
            <IconHome className="size-4 shrink-0 text-icon" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{t("move.rootTarget")}</span>
          </button>
        )}
        {stage && (
          <button type="button" className={rowClass(selected === stage.category._id)} onClick={() => setSelected(stage.category._id)}>
            <IconFolder className="size-4 shrink-0 text-icon" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{t("move.wholeStage", { name: stage.category.name })}</span>
          </button>
        )}
        {rows.map(({ category, children }) => (
          <div key={category._id} className="flex items-center gap-1">
            <button type="button" className={rowClass(selected === category._id)} onClick={() => setSelected(category._id)}>
              <IconFolder className="size-4 shrink-0 text-icon" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
              {category.hidden && <IconEyeOff className="size-3.5 shrink-0 text-muted-foreground" aria-label={t("hidden")} />}
            </button>
            {children > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("move.open", { name: category.name, label: labels.two })}
                onClick={() => {
                  setBrowse(category._id);
                  setSelected(undefined);
                }}
              >
                <IconChevronLeft className="ltr:rotate-180" />
              </Button>
            )}
          </div>
        ))}
        {rows.length === 0 && <p className="px-2.5 py-3 text-sm text-muted-foreground">{t("move.empty", { label: labels.two })}</p>}
      </div>

      {move.error && <FieldError>{move.error.message}</FieldError>}

      <DialogFooter>
        <DialogClose render={<Button variant="ghost" type="button" />}>{t("cancel")}</DialogClose>
        <Button type="button" disabled={selected === undefined || move.isPending} onClick={submit}>
          {move.isPending ? t("move.moving") : t("move.submit")}
        </Button>
      </DialogFooter>
    </>
  );
}
