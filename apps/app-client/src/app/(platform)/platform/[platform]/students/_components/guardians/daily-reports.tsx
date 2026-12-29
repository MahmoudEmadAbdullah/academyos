"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";

import type { GuardianSettings } from "../../_hooks/use-guardians";
import { REPORT_TIMES, useGuardianReportsLog } from "../../_hooks/use-guardian-reports";

const EMAIL_VARIANT = { PENDING: "warning", SENT: "success", MUTED: "muted" } as const;
const PAGE = 20;

export function DailyReports({
  settings,
  editable,
  pending,
  onSave,
}: {
  settings: GuardianSettings | undefined;
  editable: boolean;
  pending: boolean;
  onSave: (input: Partial<Pick<GuardianSettings, "dailyReport" | "dailyReportTime">>) => void;
}) {
  const t = useTranslations("guardians.daily");
  const format = useFormatter();
  const [page, setPage] = useState(1);
  const canLog = usePlatform().can("PLATFORM_GUARDIAN_REPORTS");
  const log = useGuardianReportsLog(page, canLog);
  const pages = Math.max(1, Math.ceil((log.data?.total ?? 0) / PAGE));

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="space-y-1">
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </div>
      {settings ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="flex items-center gap-3 text-sm">
            <Switch checked={settings.dailyReport} disabled={!editable || pending} onCheckedChange={(value) => onSave({ dailyReport: value })} />
            <span className="font-medium">{t("enable")}</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{t("time")}</span>
            <NativeSelect className="h-9 w-28" dir="ltr" value={settings.dailyReportTime} disabled={!editable || pending} onChange={(event) => onSave({ dailyReportTime: event.target.value })}>
              {REPORT_TIMES.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </NativeSelect>
          </label>
        </div>
      ) : (
        <Skeleton className="h-9 rounded-lg" />
      )}

      {canLog && (
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{t("logTitle")}</h3>
        {log.isPending ? (
          <Skeleton className="h-20 rounded-xl" />
        ) : !log.data?.rows.length ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("logEmpty")}</p>
        ) : (
          <>
            <ul className="divide-y rounded-xl border">
              {log.data.rows.map((row) => (
                <li key={row._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                  <span className="font-medium">{format.dateTime(new Date(`${row.day}T12:00:00+02:00`), { dateStyle: "medium" })}</span>
                  <LtrText className="text-muted-foreground">{row.email}</LtrText>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{row.children.join("، ")}</span>
                  <Badge variant={EMAIL_VARIANT[row.emailStatus]}>{t(`email.${row.emailStatus}`)}</Badge>
                  <Badge variant={row.openedAt ? "success" : "muted"}>{row.openedAt ? t("opened") : t("notOpened")}</Badge>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="flex items-center justify-end gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t("prev")}
                </Button>
                <span className="text-xs text-muted-foreground">{t("page", { page, pages })}</span>
                <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  {t("next")}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      )}
    </section>
  );
}
