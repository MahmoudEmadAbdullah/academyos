"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconArchive, IconCircleCheck, IconInbox, IconMail, IconMailOpened } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";

import { CONTACT_STATUSES, type ContactMessage, type ContactStatus, STATUS_BADGE, useContactMessages } from "../_hooks/use-support";
import { MessageSheet } from "./message-sheet";

export function MessagesView() {
  const t = useTranslations("support");
  const format = useFormatter();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ContactStatus | null>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<ContactMessage | null>(null);

  const messages = useContactMessages(page, status, search);
  const counts = messages.data?.counts;
  const rows = messages.data?.data ?? [];
  const number = (value?: number) => (value === undefined ? "—" : format.number(value));
  const when = (value: string | null) => (value ? format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" }) : "—");

  const columns: DataColumn<ContactMessage>[] = [
    {
      key: "sender",
      label: t("col.sender"),
      primary: true,
      render: (row) => (
        <button type="button" onClick={() => setOpen(row)} className="min-w-0 text-start outline-none focus-visible:underline">
          <p className={row.status === "new" ? "font-semibold" : "font-medium"}>{row.name}</p>
          <LtrText className="text-xs text-muted-foreground">{row.email}</LtrText>
        </button>
      ),
    },
    { key: "phone", label: t("col.phone"), render: (row) => <LtrText numeric className="whitespace-nowrap">{row.phone}</LtrText> },
    {
      key: "message",
      label: t("col.message"),
      render: (row) => (
        <button type="button" onClick={() => setOpen(row)} className="line-clamp-2 max-w-md text-start text-muted-foreground hover:text-foreground">
          {row.message}
        </button>
      ),
    },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <Badge variant={STATUS_BADGE[row.status]}>
          {row.status === "new" && <BadgeDot />}
          {t(`status.${row.status}`)}
        </Badge>
      ),
    },
    { key: "createdAt", label: t("col.receivedAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{when(row.createdAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("messages.title")} subtitle={t("messages.subtitle")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("stat.new")} value={number(counts?.new)} icon={IconMail} tone={counts?.new ? "warning" : "default"} loading={messages.isPending} />
        <StatCard label={t("stat.read")} value={number(counts?.read)} icon={IconMailOpened} loading={messages.isPending} />
        <StatCard label={t("stat.replied")} value={number(counts?.replied)} icon={IconCircleCheck} loading={messages.isPending} />
        <StatCard label={t("stat.archived")} value={number(counts?.archived)} icon={IconArchive} loading={messages.isPending} />
      </div>

      <ListCard
        toolbar={
          <>
            <NativeSelect
              aria-label={t("filter.status")}
              value={status ?? ""}
              className="w-44"
              onChange={(event) => {
                setStatus((event.target.value || null) as ContactStatus | null);
                setPage(1);
              }}
            >
              <option value="">{t("filter.all", { count: counts?.all ?? 0 })}</option>
              {CONTACT_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {t(`status.${option}`)} ({format.number(counts?.[option] ?? 0)})
                </option>
              ))}
            </NativeSelect>
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("messages.searchPlaceholder")}
            />
          </>
        }
      >
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(row) => row._id}
          isLoading={messages.isPending}
          isFetching={messages.isFetching}
          error={messages.error}
          onRetry={() => messages.refetch()}
          dimRow={(row) => row.status === "archived"}
          caption={t("messages.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconInbox} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("messages.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{search || status ? t("emptyFiltered") : t("messages.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={messages.data?.pagination}
          onPageChange={setPage}
        />
      </ListCard>

      <MessageSheet message={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </div>
  );
}
