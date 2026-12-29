"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconExternalLink, IconPlus, IconX } from "@easy-edu/icons";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePickerInstructors, type PickerInstructor } from "../../_hooks/use-pickers";

const DEFAULT_MAX = 24;

function Face({ instructor }: { instructor?: PickerInstructor }) {
  if (instructor?.photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={instructor.photoUrl} alt="" className="size-7 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
      {instructor?.name.trim().charAt(0) ?? "؟"}
    </span>
  );
}

export function InstructorsField({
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
  const { subdomain } = usePlatform();
  const ids = Array.isArray(value) ? (value as string[]) : [];
  const query = usePickerInstructors();
  const instructors = query.data ?? [];
  const byId = new Map(instructors.map((item) => [item._id, item]));
  const rest = instructors.filter((item) => !ids.includes(item._id));
  const full = ids.length >= max;

  const move = (index: number, step: number) => {
    const next = [...ids];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    onCommit(next);
  };

  const manage = (
    <Link
      href={platformHref(subdomain, "/courses/instructors")}
      target="_blank"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
    >
      {t("manageInstructors")}
      <IconExternalLink className="size-3.5" />
    </Link>
  );

  if (query.isPending) return <p className="text-xs text-muted-foreground">…</p>;
  if (!instructors.length) {
    return (
      <div className="space-y-2">
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("noInstructors")}</p>
        {manage}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {ids.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {ids.map((id, index) => {
            const instructor = byId.get(id);
            return (
              <li key={id} className="flex items-center gap-2 px-2.5 py-2 text-sm">
                <Face instructor={instructor} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{instructor?.name ?? t("instructorMissing")}</span>
                  {instructor && !instructor.visible ? (
                    <span className="block text-[11px] text-destructive">{t("instructorHidden")}</span>
                  ) : instructor?.title ? (
                    <span className="block truncate text-[11px] text-muted-foreground">{instructor.title}</span>
                  ) : null}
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
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">{t("allInstructorsHint")}</p>
      )}

      {rest.length ? (
        <ul className="space-y-1">
          {rest.map((instructor) => (
            <li key={instructor._id}>
              <button
                type="button"
                disabled={disabled || full}
                onClick={() => onCommit([...ids, instructor._id])}
                className="flex w-full items-center gap-2 rounded-lg border border-dashed px-2.5 py-1.5 text-start text-[13px] text-muted-foreground transition-colors hover:border-solid hover:bg-muted/50 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                <IconPlus className="size-3.5 shrink-0" />
                <Face instructor={instructor} />
                <span className="min-w-0 flex-1 truncate">{instructor.name}</span>
                {!instructor.visible ? <span className="text-[11px] text-destructive">{t("instructorHidden")}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {manage}
    </div>
  );
}
