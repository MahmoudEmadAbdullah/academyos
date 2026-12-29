"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconChevronLeft, IconExternalLink, IconPlus, IconSitemap, IconX } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { CATEGORY_LIMITS, buildTree, useCourseCategories, usePick, useSetCourseCategories } from "../../_hooks/use-categories";
import { CategoryIcon } from "../../_components/categories/category-icons";

export function CourseCategories({ courseId, value, editable }: { courseId: string; value: string[]; editable: boolean }) {
  const t = useTranslations("categories");
  const pick = usePick();
  const { subdomain } = usePlatform();
  const query = useCourseCategories();
  const setCategories = useSetCourseCategories(courseId);
  const [optimistic, setOptimistic] = useState<string[] | null>(null);
  const ids = optimistic ?? value;

  if (!query.data) return null;
  const { categories, settings } = query.data;
  const manage = platformHref(subdomain, "/courses");

  if (!categories.length) {
    if (settings.chosen && settings.preset === "NONE") return null;
    return (
      <Link
        href={manage}
        className="group flex items-center gap-3 rounded-xl border border-dashed p-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
      >
        <IconSitemap className="size-6 shrink-0 text-icon" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-xs text-muted-foreground">{t("course.setupHint")}</span>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary">
          {t("course.setupAction")}
          <IconChevronLeft className="size-3.5 ltr:rotate-180" aria-hidden="true" />
        </span>
      </Link>
    );
  }

  const school = settings.preset === "SCHOOL";
  const byId = new Map(categories.map((item) => [item._id, item]));
  const tree = buildTree(categories);
  const full = ids.length >= CATEGORY_LIMITS.perCourse;
  const pathOf = (id: string) => {
    const item = byId.get(id);
    if (!item) return "…";
    const parent = item.parent ? byId.get(item.parent) : null;
    return parent ? `${parent.shortName || parent.name} / ${item.name}` : item.name;
  };

  const overlaps = ids
    .map((id) => byId.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item?.parent && ids.includes(item.parent)))
    .reduce<Map<string, string[]>>((map, child) => map.set(child.parent!, [...(map.get(child.parent!) ?? []), child._id]), new Map());

  const commit = (next: string[]) => {
    setOptimistic(next);
    setCategories.mutate(next, { onSettled: () => setOptimistic(null) });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{school ? pick(settings.levelTwo) : t("course.field")}</span>
        <Link href={manage} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          {t("course.manage")}
          <IconExternalLink className="size-3.5" />
        </Link>
      </div>

      {ids.length ? (
        <ul className="flex flex-wrap gap-2">
          {ids.map((id, index) => {
            const item = byId.get(id);
            return (
              <li
                key={id}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-card py-1 ps-2.5 pe-1 text-sm shadow-xs"
              >
                <CategoryIcon icon={item?.icon ?? (item?.parent ? byId.get(item.parent)?.icon : null)} className="size-4 shrink-0 text-icon" />
                <span className="min-w-0 truncate">{pathOf(id)}</span>
                {index === 0 && ids.length > 1 && <Badge variant="muted" size="sm">{t("course.main")}</Badge>}
                {editable && (
                  <button
                    type="button"
                    aria-label={`${t("course.remove")} — ${pathOf(id)}`}
                    disabled={setCategories.isPending}
                    className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => commit(ids.filter((item) => item !== id))}
                  >
                    <IconX className="size-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("course.none")}</p>
      )}

      {editable && (
        <div className="flex items-center gap-2">
          <IconPlus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <NativeSelect
            aria-label={t(school ? "course.addSchool" : "course.add")}
            className="flex-1"
            value=""
            disabled={full || setCategories.isPending}
            onChange={(event) => event.target.value && commit([...ids, event.target.value])}
          >
            <option value="">{full ? t("course.max", { max: CATEGORY_LIMITS.perCourse }) : t(school ? "course.addSchool" : "course.add")}</option>
            {tree.map(({ category, children }) => (
              <optgroup key={category._id} label={category.name}>
                {!ids.includes(category._id) && <option value={category._id}>{category.name}</option>}
                {children
                  .filter((child) => !ids.includes(child._id))
                  .map((child) => (
                    <option key={child._id} value={child._id}>
                      {`— ${child.name}`}
                    </option>
                  ))}
              </optgroup>
            ))}
          </NativeSelect>
        </div>
      )}

      <p className="text-xs text-muted-foreground">{t("course.hint", { max: CATEGORY_LIMITS.perCourse })}</p>
      {[...overlaps].map(([stageId, children]) => {
        const stage = byId.get(stageId);
        const names = children.map((id) => byId.get(id)?.name ?? "").join("، ");
        return (
          <div key={stageId} role="status" className="space-y-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2.5 text-xs">
            <p className="flex gap-2">
              <IconAlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
              <span>{t("course.overlap", { stage: stage?.name ?? "", grades: names, count: children.length })}</span>
            </p>
            {editable && (
              <div className="flex flex-wrap gap-2 ps-6">
                <button
                  type="button"
                  disabled={setCategories.isPending}
                  className="rounded-md border bg-card px-2.5 py-1 font-medium hover:bg-muted"
                  onClick={() => commit(ids.filter((id) => id !== stageId))}
                >
                  {t("course.keepGrades", { count: children.length })}
                </button>
                <button
                  type="button"
                  disabled={setCategories.isPending}
                  className="rounded-md border bg-card px-2.5 py-1 font-medium hover:bg-muted"
                  onClick={() => commit(ids.filter((id) => !children.includes(id)))}
                >
                  {t("course.keepStage", { stage: stage?.shortName || stage?.name || "" })}
                </button>
              </div>
            )}
          </div>
        );
      })}

      {setCategories.error && <FieldError>{setCategories.error.message}</FieldError>}
    </div>
  );
}
