"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconShieldLock } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { type DateRange, DateRangeFilter } from "@/components/custom/date-range-filter";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";

import { SUPPORT_SESSIONS_PAGE_SIZE, type SupportSession, type SupportSessionState, useSupportSessions } from "../_hooks/use-support-sessions";

const STATE_BADGE: Record<SupportSessionState, "success" | "warning" | "muted"> = {
  active: "success",
  pending: "warning",
  ended: "muted",
  unused: "muted",
};

export function SupportSessionsView() {
  const t = useTranslations("supportSessions");
  const format = useFormatter();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRange>({ from: "", to: "" });
  const sessions = useSupportSessions(page, search, range);

  const moment = (value: string | null) => (value ? format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" }) : "—");
  const clock = (value: string | null) => (value ? format.dateTime(new Date(value), { timeStyle: "short" }) : "—");

  const person = (party: SupportSession["admin"]) =>
    party ? (
      <div className="flex min-w-0 items-center gap-2.5">
        <UserAvatar name={party.fullname} shape="rounded" className="size-8" />
        <div className="min-w-0">
          <p className="truncate font-medium">{party.fullname}</p>
          <p className="truncate text-xs text-muted-foreground">
            <LtrText numeric={!party.email}>{party.email ?? party.phone ?? ""}</LtrText>
          </p>
        </div>
      </div>
    ) : (
      <span className="text-muted-foreground">{t("deletedAccount")}</span>
    );

  const columns: DataColumn<SupportSession>[] = [
    { key: "admin", label: t("col.admin"), primary: true, render: (row) => person(row.admin) },
    { key: "owner", label: t("col.owner"), render: (row) => person(row.owner) },
    {
      key: "platform",
      label: t("col.platform"),
      render: (row) => (
        <LtrText className="font-medium">{row.subdomain}</LtrText>
      ),
    },
    {
      key: "reason",
      label: t("col.reason"),
      render: (row) => (
        <p className="max-w-xs whitespace-normal break-words text-muted-foreground" dir="auto">
          {row.reason}
        </p>
      ),
    },
    {
      key: "state",
      label: t("col.state"),
      render: (row) => (
        <Badge variant={STATE_BADGE[row.state] ?? "muted"}>
          {row.state === "active" && <BadgeDot />}
          {t(`state.${row.state}`)}
        </Badge>
      ),
    },
    { key: "requestedAt", label: t("col.requestedAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{moment(row.requestedAt)}</span> },
    {
      key: "duration",
      label: t("col.session"),
      render: (row) =>
        row.startedAt ? (
          <span className="whitespace-nowrap text-muted-foreground" dir="ltr">
            {clock(row.startedAt)} – {row.endedAt ? clock(row.endedAt) : row.state === "active" ? "…" : "—"}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    { key: "ip", label: t("col.ip"), render: (row) => (row.ip ? <LtrText numeric className="text-xs text-muted-foreground">{row.ip}</LtrText> : <span className="text-muted-foreground">—</span>) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <ListCard
        toolbar={
          <>
            <DateRangeFilter
              value={range}
              onChange={(value) => {
                setRange(value);
                setPage(1);
              }}
            />
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("searchPlaceholder")}
            />
          </>
        }
      >
        <DataTable
          columns={columns}
          data={sessions.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={sessions.isPending}
          isFetching={sessions.isFetching}
          error={sessions.error}
          onRetry={() => sessions.refetch()}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconShieldLock} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{search || range.from || range.to ? t("emptyFiltered") : t("emptyHint")}</p>
              </div>
            </div>
          }
          pagination={sessions.data?.pagination ?? { page, limit: SUPPORT_SESSIONS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>
    </div>
  );
}
