"use client";

import { useFormatter, useTranslations } from "next-intl";

import type { TermState } from "../../../_hooks/use-schedule-board";

type TermLike = { name: string; startsOn: string | null; endsOn: string | null };

export function useTermLabel() {
  const format = useFormatter();
  const t = useTranslations("schedule.terms");
  const day = (value: string) => format.dateTime(new Date(`${value}T12:00:00`), { day: "numeric", month: "long", year: "numeric" });
  const range = (term: TermLike) => (term.startsOn && term.endsOn ? t("range", { from: day(term.startsOn), to: day(term.endsOn) }) : t("undatedRange"));
  return Object.assign((term: TermLike) => term.name || range(term), { range, day });
}

export const TERM_STATE_TONE: Record<TermState, string> = {
  current: "bg-primary/12 text-primary",
  upcoming: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
  ended: "bg-muted text-muted-foreground",
  undated: "bg-muted text-muted-foreground",
};
