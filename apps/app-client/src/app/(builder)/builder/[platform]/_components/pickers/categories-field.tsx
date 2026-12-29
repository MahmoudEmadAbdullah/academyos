"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconExternalLink, IconPlus, IconX } from "@easy-edu/icons";

import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePickerCategories, type PickerCategory } from "../../_hooks/use-pickers";

const DEFAULT_MAX = 12;

function pathOf(item: PickerCategory | undefined, byId: Map<string, PickerCategory>) {
  if (!item) return null;
  const parent = item.parent ? byId.get(item.parent) : undefined;
  return parent ? `${parent.shortName || parent.name} / ${item.name}` : item.name;
}

function ManageLink() {
  const t = useTranslations("theme.picker");
  const { subdomain } = usePlatform();
  return (
    <Link
      href={platformHref(subdomain, "/courses")}
      target="_blank"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
    >
      {t("manageCategories")}
      <IconExternalLink className="size-3.5" />
    </Link>
  );
}

export function CategoriesField({
  value,
  max = DEFAULT_MAX,
  disabled,
  onCommit,
}: {
  value: unknown;
  max?: number;
  disabled?: boolean;
  onCommit: (value: string[]) => void;
}) {
  const t = useTranslations("theme.picker");
  const ids = Array.isArray(value) ? (value as string[]) : [];
  const query = usePickerCategories();
  const all = query.data ?? [];
  const byId = new Map(all.map((item) => [item._id, item]));
  const roots = all.filter((item) => !item.parent);
  const full = ids.length >= max;

  const move = (index: number, step: number) => {
    const next = [...ids];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    onCommit(next);
  };

  if (query.isPending) return <p className="text-xs text-muted-foreground">…</p>;
  if (!all.length) {
    return (
      <div className="space-y-2">
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("noCategories")}</p>
        <ManageLink />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {ids.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {ids.map((id, index) => {
            const item = byId.get(id);
            return (
              <li key={id} className="flex items-center gap-2 px-2.5 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{pathOf(item, byId) ?? t("categoryMissing")}</span>
                  {item?.hidden ? <span className="block text-[11px] text-destructive">{t("categoryHidden")}</span> : null}
                </span>
                <button
                  type="button"
                  disabled={disabled || index === 0}
                  aria-label={t("moveUp")}
                  className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
                  onClick={() => move(index, -1)}
                >
                  <IconArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled || index === ids.length - 1}
                  aria-label={t("moveDown")}
                  className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
                  onClick={() => move(index, 1)}
                >
                  <IconArrowDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={t("remove")}
                  className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => onCommit(ids.filter((item) => item !== id))}
                >
                  <IconX className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("allCategoriesHint")}</p>
      )}

      <div className="flex items-center gap-2">
        <IconPlus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <NativeSelect
          aria-label={t("addCategory")}
          className="h-9 flex-1"
          value=""
          disabled={disabled || full}
          onChange={(event) => event.target.value && onCommit([...ids, event.target.value])}
        >
          <option value="">{t("addCategory")}</option>
          {roots.map((root) => (
            <optgroup key={root._id} label={root.name}>
              {!ids.includes(root._id) && <option value={root._id}>{root.name}</option>}
              {all
                .filter((item) => item.parent === root._id && !ids.includes(item._id))
                .map((child) => (
                  <option key={child._id} value={child._id}>
                    {`— ${child.name}`}
                  </option>
                ))}
            </optgroup>
          ))}
        </NativeSelect>
      </div>

      <ManageLink />
    </div>
  );
}

export function CourseCategoryField({
  id,
  value,
  emptyLabel,
  disabled,
  onCommit,
}: {
  id: string;
  value: unknown;
  emptyLabel?: string;
  disabled?: boolean;
  onCommit: (value: string | undefined) => void;
}) {
  const t = useTranslations("theme.picker");
  const query = usePickerCategories();
  const all = query.data ?? [];
  const roots = all.filter((item) => !item.parent);

  if (!query.isPending && !all.length) {
    return (
      <div className="space-y-2">
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("noCategories")}</p>
        <ManageLink />
      </div>
    );
  }

  return (
    <NativeSelect
      id={id}
      value={typeof value === "string" ? value : ""}
      disabled={disabled}
      className="h-9 w-full"
      onChange={(event) => onCommit(event.target.value || undefined)}
    >
      <option value="">{emptyLabel ?? t("anyCategory")}</option>
      {roots.map((root) => (
        <optgroup key={root._id} label={root.name}>
          <option value={root._id}>{root.name}</option>
          {all
            .filter((item) => item.parent === root._id)
            .map((child) => (
              <option key={child._id} value={child._id}>
                {`— ${child.name}`}
              </option>
            ))}
        </optgroup>
      ))}
    </NativeSelect>
  );
}
