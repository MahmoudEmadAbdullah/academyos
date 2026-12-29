"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { IconCalendarOff, IconPlus, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { type ScheduleTerm, useScheduleTermActions, useScheduleTerms } from "../../_hooks/use-schedule-board";
import { NewTermDialog } from "./board/term-dialog";
import { TERM_STATE_TONE, useTermLabel } from "./board/term-label";

const STATE_ORDER = { current: 0, upcoming: 1, undated: 2, ended: 3 } as const;

export function TermsArchive() {
  const t = useTranslations("schedule.terms");
  const format = useFormatter();
  const label = useTermLabel();
  const confirm = useConfirm();
  const router = useRouter();
  const { subdomain, can } = usePlatform();
  const canAdmin = can("PLATFORM_SCHEDULE_MANAGE");
  const [year, setYear] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const terms = useScheduleTerms(year);
  const actions = useScheduleTermActions();

  const rows = [...(terms.data?.terms ?? [])].sort(
    (a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || (b.startsOn ?? "").localeCompare(a.startsOn ?? ""),
  );
  const groups = new Map<string, ScheduleTerm[]>();
  for (const row of rows) {
    const key = row.academicYear ?? "";
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : b.localeCompare(a)));
  const yearLabel = (value: string) => t("year", { year: value.replace("/", " / ") });

  const remove = async (row: ScheduleTerm) => {
    const ok = await confirm({
      title: t("deleteTitle", { name: label(row) }),
      description: t("deleteHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) actions.remove.mutate(row._id);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="basis-72 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {canAdmin ? (
          <Button size="sm" onClick={() => setCreating(true)}>
            <IconPlus />
            {t("new")}
          </Button>
        ) : null}
      </header>

      <div className="flex flex-wrap items-center gap-2.5">
        <NativeSelect
          value={year ?? ""}
          onChange={(event) => setYear(event.target.value || null)}
          className="h-9 w-auto min-w-44"
          aria-label={t("yearFilter")}
        >
          <option value="">{t("allYears")}</option>
          {(terms.data?.years ?? []).map((value) => (
            <option key={value} value={value}>
              {yearLabel(value)}
            </option>
          ))}
        </NativeSelect>
      </div>

      {terms.isPending ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : terms.error ? (
        <p className="text-sm text-destructive">{terms.error.message}</p>
      ) : !rows.length ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconCalendarOff className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{year ? t("emptyFilteredTitle") : t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{year ? t("emptyFilteredHint") : t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        ordered.map(([key, items]) => (
          <section key={key || "undated"} className="space-y-2.5">
            <h2 className="text-sm font-medium text-muted-foreground">{key ? yearLabel(key) : t("undatedGroup")}</h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((row) => (
                <article key={row._id} className="relative flex flex-col gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">{label.range(row)}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap", TERM_STATE_TONE[row.state])}>
                        {t(`state.${row.state}`)}
                      </span>
                    </div>
                    <Link
                      href={`${platformHref(subdomain, "/courses/schedule")}?board=${row._id}`}
                      className="block font-semibold after:absolute after:inset-0 hover:underline"
                    >
                      {row.name || label.range(row)}
                    </Link>
                  </div>
                  <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-3 text-center text-xs">
                    <div>
                      <dt className="text-muted-foreground">{t("stats.entries")}</dt>
                      <dd className="mt-0.5 text-base font-semibold">{format.number(row.entries)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("stats.instructors")}</dt>
                      <dd className="mt-0.5 text-base font-semibold">{format.number(row.instructors)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("stats.held")}</dt>
                      <dd className="mt-0.5 text-base font-semibold">
                        {row.sessions ? t("stats.heldOf", { held: format.number(row.held), total: format.number(row.sessions) }) : "—"}
                      </dd>
                    </div>
                  </dl>
                  {!row.publishedAt ? (
                    <div className="relative z-10 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{t("notPublished")}</span>
                      {canAdmin ? (
                        <Button variant="ghost" size="icon-sm" aria-label={t("delete")} onClick={() => void remove(row)}>
                          <IconTrash />
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        ))
      )}

      {creating ? (
        <NewTermDialog
          copyFrom={null}
          onClose={() => setCreating(false)}
          onCreated={(board) => {
            setCreating(false);
            router.push(`${platformHref(subdomain, "/courses/schedule")}?board=${board._id}`);
          }}
        />
      ) : null}
    </div>
  );
}
