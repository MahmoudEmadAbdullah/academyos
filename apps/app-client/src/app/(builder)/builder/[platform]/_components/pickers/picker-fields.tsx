"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconListDetails, IconPencil, IconPlus, IconX } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";

import { usePickerCourses, usePickerMenus, usePickerOffers } from "../../_hooks/use-pickers";
import { CoursesPickerDialog } from "./courses-picker-dialog";
import { MenuPickerDialog } from "./menu-picker-dialog";

const DEFAULT_MAX = 24;

export function CoursesField({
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
  const [open, setOpen] = useState(false);
  const query = usePickerCourses({ search: "", pages: 1, pinned: ids });
  const titles = new Map((query.data?.courses ?? []).map((course) => [course._id, course.title]));

  return (
    <div className="space-y-2">
      {ids.length > 0 ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {ids.map((id, index) => (
            <li key={id} className="flex items-center gap-2.5 px-2.5 py-2 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{titles.get(id) ?? "…"}</span>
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
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("latestHint")}</p>
      )}

      <Button variant="outline" className="w-full" disabled={disabled} onClick={() => setOpen(true)}>
        {ids.length ? <IconPencil data-icon="inline-start" /> : <IconPlus data-icon="inline-start" />}
        {t(ids.length ? "editCourses" : "pickCourses")}
      </Button>

      <CoursesPickerDialog
        open={open}
        value={ids}
        max={max}
        onClose={() => setOpen(false)}
        onSave={(next) => {
          setOpen(false);
          onCommit(next);
        }}
      />
    </div>
  );
}

export function MenuField({
  value,
  disabled,
  onCommit,
}: {
  value: unknown;
  disabled?: boolean;
  onCommit: (value: string | undefined) => void;
}) {
  const t = useTranslations("theme.picker");
  const handle = typeof value === "string" && value ? value : null;
  const [open, setOpen] = useState(false);
  const menus = usePickerMenus(Boolean(handle));
  const menu = menus.data?.find((item) => item.handle === handle);

  return (
    <div className="space-y-2">
      {handle ? (
        <div className="relative flex items-center gap-3 rounded-xl border bg-muted/30 p-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <IconListDetails className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{menu?.title ?? (menus.isPending ? "…" : t("menuMissing"))}</span>
            <span dir="ltr" className="block truncate text-xs text-muted-foreground rtl:text-end">
              {handle}
            </span>
          </span>
          <button
            type="button"
            disabled={disabled}
            aria-label={t("remove")}
            className="grid size-6 place-items-center rounded-full bg-foreground/70 text-background hover:bg-foreground"
            onClick={() => onCommit(undefined)}
          >
            <IconX className="size-3.5" />
          </button>
        </div>
      ) : null}

      <Button variant="outline" className="w-full" disabled={disabled} onClick={() => setOpen(true)}>
        {handle ? <IconPencil data-icon="inline-start" /> : <IconPlus data-icon="inline-start" />}
        {t(handle ? "changeMenu" : "pickMenu")}
      </Button>

      <MenuPickerDialog
        open={open}
        value={handle}
        onClose={() => setOpen(false)}
        onPick={(next) => {
          setOpen(false);
          onCommit(next);
        }}
      />
    </div>
  );
}

export function OffersField({
  value,
  disabled,
  onCommit,
}: {
  value: unknown;
  disabled?: boolean;
  onCommit: (value: string[]) => void;
}) {
  const t = useTranslations("theme.picker");
  const ids = Array.isArray(value) ? (value as string[]) : [];
  const query = usePickerOffers();
  const offers = query.data?.offers ?? [];
  const byId = new Map(offers.map((offer) => [offer._id, offer]));
  const rest = offers.filter((offer) => !ids.includes(offer._id));

  const move = (index: number, step: number) => {
    const next = [...ids];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    onCommit(next);
  };

  if (query.isPending) return <p className="text-xs text-muted-foreground">…</p>;
  if (!offers.length) return <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("noOffers")}</p>;

  return (
    <div className="space-y-2">
      {ids.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {ids.map((id, index) => {
            const offer = byId.get(id);
            return (
              <li key={id} className="flex items-center gap-1.5 px-2.5 py-2 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{offer?.title ?? t("offerMissing")}</span>
                  {offer && !offer.active ? <span className="block text-[11px] text-destructive">{t("offerInactive")}</span> : null}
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
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("allOffersHint")}</p>
      )}

      {rest.length ? (
        <ul className="space-y-1">
          {rest.map((offer) => (
            <li key={offer._id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onCommit([...ids, offer._id])}
                className="flex w-full items-center gap-2 rounded-lg border border-dashed px-2.5 py-2 text-start text-[13px] text-muted-foreground transition-colors hover:border-solid hover:bg-muted/50 hover:text-foreground"
              >
                <IconPlus className="size-3.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{offer.title}</span>
                {!offer.active ? <span className="text-[11px] text-destructive">{t("offerInactive")}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
