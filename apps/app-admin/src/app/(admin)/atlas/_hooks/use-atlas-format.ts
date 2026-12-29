"use client";

import { useMemo } from "react";
import { useFormatter } from "next-intl";

export function useAtlasFormat() {
  const format = useFormatter();
  return useMemo(
    () => ({
      number: (value: number) => format.number(value),
      compact: (value: number) => format.number(value, { notation: "compact", maximumFractionDigits: 1 }),
      cost: (value: number | null | undefined) =>
        value == null ? "—" : `$${format.number(value, { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 4 : 2 })}`,
      moment: (value: string | null) => (value ? format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" }) : "—"),
    }),
    [format],
  );
}
