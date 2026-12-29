"use client";

import { useMemo } from "react";
import { useFormatter } from "next-intl";

const LONG = { year: "numeric", month: "long", day: "numeric" } as const;
const SHORT = { day: "numeric", month: "short" } as const;

type DateInput = string | number | Date | null | undefined;

export function useDateFormat() {
  const format = useFormatter();

  return useMemo(() => {
    const render = (options: typeof LONG | typeof SHORT) =>
      (value: DateInput, fallback = "—") =>
        value ? format.dateTime(new Date(value), options) : fallback;

    return {
      long: render(LONG),
      short: render(SHORT),
    };
  }, [format]);
}
