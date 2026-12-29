"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCheck, IconDevices, IconMapPin, IconShieldCheck, IconUserCheck, IconUserOff } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { initialsOf } from "@academyos/frontend-shared/lib/utils/format";
import { SearchBar, type SearchTab } from "@/components/custom/search-bar";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { useSetStudentStatus } from "../../_hooks/use-platform-students";
import { type SharingAlert, useDismissSharingAlert, useSharingAlerts } from "../../_hooks/use-sharing-alerts";
import type { EnumKey, PlatformAccountStatus } from "@academyos/enums";

type Filter = "OPEN" | "ALL";

const CITY_LIMIT = 2;
const DEVICE_LIMIT = 3;
const PAGE_SIZE = 20;

export function SharingAlertsView() {
  const t = useTranslations("sharing");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = usePlatform();
  const editable = can("PLATFORM_STUDENTS_WRITE");

  const [filter, setFilter] = useState<Filter>("OPEN");
  const [page, setPage] = useState(1);
  const alerts = useSharingAlerts({ includeDismissed: filter === "ALL", page });
  const dismiss = useDismissSharingAlert();
  const setStatus = useSetStudentStatus();
  const [statusOverride, setStatusOverride] = useState<Record<string, EnumKey<typeof PlatformAccountStatus>>>({});

  const open = alerts.data?.open ?? 0;
  const tabs: SearchTab<Filter>[] = [
    { value: "OPEN", label: t("filterOpen"), count: alerts.data?.open },
    { value: "ALL", label: t("filterAll") },
  ];

  const toggleStudent = async (alert: SharingAlert) => {
    const student = alert.student;
    if (!student) return;
    const current = statusOverride[student._id] ?? student.status;
    const next = current === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const ok = await confirm({
      title: next === "SUSPENDED" ? t("suspendTitle", { name: student.name ?? student.phone ?? "" }) : t("activateTitle", { name: student.name ?? student.phone ?? "" }),
      description: next === "SUSPENDED" ? t("suspendHint") : t("activateHint"),
      confirmLabel: next === "SUSPENDED" ? t("suspend") : t("activate"),
      destructive: next === "SUSPENDED",
    });
    if (!ok) return;
    setStatus.mutate(
      { student: student._id, status: next },
      { onSuccess: () => setStatusOverride((map) => ({ ...map, [student._id]: next })) },
    );
  };

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 overflow-hidden rounded-2xl border bg-card md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div className={cn("flex flex-col justify-center gap-1 border-b p-6 md:border-b-0 md:border-e", open > 0 ? "bg-gradient-to-br from-warning/[0.10] to-transparent" : "bg-gradient-to-br from-success/[0.08] to-transparent")}>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            {open > 0 ? <IconAlertTriangle className="size-5 text-warning" aria-hidden="true" /> : <IconShieldCheck className="size-5 text-success" aria-hidden="true" />}
            {t("filterOpen")}
          </span>
          <span className="text-4xl font-semibold tabular-nums">{alerts.data ? open : "—"}</span>
          <span className="text-xs text-muted-foreground">{open > 0 ? t("openHint") : t("allClear")}</span>
        </div>
        <div className="flex flex-col justify-center gap-3 p-6">
          <p className="text-sm font-medium">{t("howTitle")}</p>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1.5 text-sm">
              <IconMapPin className="size-4 text-icon" aria-hidden="true" />
              {t("ruleCities", { count: CITY_LIMIT })}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1.5 text-sm">
              <IconDevices className="size-4 text-icon" aria-hidden="true" />
              {t("ruleDevices", { count: DEVICE_LIMIT })}
            </span>
          </div>
          <p className="max-w-2xl text-xs leading-6 text-muted-foreground">{t("explain")}</p>
        </div>
      </section>

      <SearchBar
        value=""
        onValueChange={() => undefined}
        searchable={false}
        tabs={tabs}
        tab={filter}
        onTabChange={(value) => {
          setFilter(value);
          setPage(1);
        }}
        pending={alerts.isFetching}
      />

      {(dismiss.error || setStatus.error) && <p className="text-sm text-destructive">{(dismiss.error ?? setStatus.error)?.message}</p>}

      {alerts.isPending ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : alerts.error || !alerts.data ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
          <p className="text-sm text-muted-foreground">{t("loadError")}</p>
          <Button variant="outline" size="sm" onClick={() => alerts.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : alerts.data.alerts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border py-14 text-center">
          <IconShieldCheck className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <>
          <ul className={cn("grid grid-cols-1 gap-3 lg:grid-cols-2", alerts.isPlaceholderData && "opacity-60")}>
            {alerts.data.alerts.map((alert) => {
              const student = alert.student;
              const status = student ? (statusOverride[student._id] ?? student.status) : null;
              const dismissing = dismiss.isPending && dismiss.variables === alert._id;
              return (
                <li
                  key={alert._id}
                  className={cn("relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md", alert.dismissedAt ? "opacity-60" : "border-warning/40")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning/15 text-sm font-semibold text-warning">
                      {initialsOf(student?.name)}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-semibold">{student?.name ?? t("noName")}</p>
                      {student?.phone && (
                        <p dir="ltr" className="text-start text-xs text-muted-foreground tabular-nums">
                          {student.phone}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <time dateTime={alert.day} className="text-sm font-medium">
                        {format.dateTime(new Date(`${alert.day}T12:00:00`), { weekday: "long", day: "numeric", month: "long" })}
                      </time>
                      {status === "SUSPENDED" ? (
                        <Badge variant="muted">{t("suspended")}</Badge>
                      ) : alert.dismissedAt ? (
                        <Badge variant="muted">{t("dismissed")}</Badge>
                      ) : (
                        <Badge variant="warning">{t("needsReview")}</Badge>
                      )}
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div className={cn("rounded-xl border p-3", alert.reasons.includes("CITIES") && "border-warning/40 bg-warning/5")}>
                      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <IconMapPin className="size-4" aria-hidden="true" />
                        {t("cities", { count: alert.cities.length })}
                      </dt>
                      <dd className="mt-1 font-medium">{alert.cities.length ? alert.cities.join("، ") : t("noCity")}</dd>
                    </div>
                    <div className={cn("rounded-xl border p-3", alert.reasons.includes("DEVICES") && "border-warning/40 bg-warning/5")}>
                      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <IconDevices className="size-4" aria-hidden="true" />
                        {t("devicesLabel")}
                      </dt>
                      <dd className="mt-1 font-medium">{t("devices", { count: alert.devices })}</dd>
                    </div>
                  </dl>

                  {editable && student && (
                    <div className="mt-auto flex flex-wrap justify-end gap-2">
                      <Button size="sm" variant={status === "SUSPENDED" ? "outline" : "destructive"} disabled={setStatus.isPending} onClick={() => toggleStudent(alert)}>
                        {status === "SUSPENDED" ? <IconUserCheck data-icon="inline-start" /> : <IconUserOff data-icon="inline-start" />}
                        {status === "SUSPENDED" ? t("activate") : t("suspend")}
                      </Button>
                      {!alert.dismissedAt && (
                        <Button size="sm" variant="outline" disabled={dismissing} onClick={() => dismiss.mutate(alert._id)}>
                          <IconCheck data-icon="inline-start" />
                          {t("dismiss")}
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <DataPager
            pagination={{
              page: alerts.data.page,
              limit: PAGE_SIZE,
              totalPages: alerts.data.pages,
              totalItems: alerts.data.total,
              hasPrev: alerts.data.page > 1,
              hasNext: alerts.data.page < alerts.data.pages,
            }}
            onPageChange={setPage}
            pageSizeOptions={[PAGE_SIZE]}
          />
        </>
      )}
    </div>
  );
}
