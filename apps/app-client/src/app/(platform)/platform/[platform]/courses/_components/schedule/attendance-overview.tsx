"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconUsers } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useAttendanceOverview } from "../../_hooks/use-attendance";
import { InstructorTag } from "./instructor-tag";

const DAY = 86_400_000;

export function AttendanceOverview() {
  const t = useTranslations("attendance");
  const format = useFormatter();
  const { subdomain } = usePlatform();
  const [days, setDays] = useState(30);
  const [today] = useState(() => Date.now());
  const range = useMemo(() => {
    const to = new Date(Math.ceil(today / DAY) * DAY + DAY);
    return { from: new Date(to.getTime() - (days + 1) * DAY).toISOString(), to: to.toISOString() };
  }, [days, today]);
  const overview = useAttendanceOverview(range);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="basis-72 text-sm text-muted-foreground">{t("overview.intro")}</p>
        <NativeSelect aria-label={t("overview.period")} className="h-9 w-auto" value={days} onChange={(event) => setDays(Number(event.target.value))}>
          {[7, 30, 90].map((value) => (
            <option key={value} value={value}>
              {t("overview.days", { count: value })}
            </option>
          ))}
        </NativeSelect>
      </div>
      {overview.isPending ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : overview.error ? (
        <p className="text-sm text-destructive">{overview.error.message}</p>
      ) : !overview.data?.length ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
          <IconUsers className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("overview.emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("overview.emptyHint")}</p>
          </div>
        </div>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {overview.data.map((row) => (
            <li key={row.session._id}>
              <Link
                href={platformHref(subdomain, `/courses/schedule/${row.session._id}`)}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm hover:bg-muted/40"
              >
                <div className="min-w-0 basis-60 flex-1">
                  <p className="truncate font-medium">{row.session.title}</p>
                  <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <InstructorTag name={row.session.instructor?.name} />
                    <span className="min-w-0 truncate text-xs text-muted-foreground">
                      {[
                        format.dateTime(new Date(row.session.startsAt), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
                        row.session.group?.name,
                        row.session.course?.name,
                      ]
                        .filter(Boolean)
                        .join(t("sep"))}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="success">{t("count.present", { count: row.present })}</Badge>
                  <Badge variant="warning">{t("count.late", { count: row.late })}</Badge>
                  <Badge variant="destructive">{t("count.absent", { count: row.absent })}</Badge>
                  {row.excused > 0 && <Badge variant="default">{t("count.excused", { count: row.excused })}</Badge>}
                  {!row.closed && <Badge variant="muted">{t("overview.open")}</Badge>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
