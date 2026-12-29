"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconBan, IconCircleCheck, IconDots, IconExternalLink, IconInfoCircle, IconSchool, IconShieldLock } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { type DateRange, DateRangeFilter } from "@/components/custom/date-range-filter";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { ImpersonateDialog } from "../../users/_components/impersonate-dialog";
import { PLATFORMS_PAGE_SIZE, type PlatformRow, usePlatforms, useSetPlatformInternal, useSetPlatformStatus } from "../_hooks/use-platforms";

export function PlatformsView({ internalOnly = false }: { internalOnly?: boolean }) {
  const t = useTranslations("platforms");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = useAdmin();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRange>({ from: "", to: "" });
  const [entering, setEntering] = useState<PlatformRow | null>(null);

  const platforms = usePlatforms(page, search, range, internalOnly);
  const setPlatformStatus = useSetPlatformStatus();
  const setInternal = useSetPlatformInternal();
  const canWrite = can("PLATFORMS_WRITE");
  const canEnter = can("PLATFORMS_IMPERSONATE");
  const actionError = setPlatformStatus.error ?? setInternal.error;

  const moment = (value: string | null) => (value ? format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" }) : "—");

  const toggle = async (row: PlatformRow) => {
    const suspend = row.status === "ACTIVE";
    const ok = await confirm({
      title: t(suspend ? "suspendTitle" : "activateTitle"),
      description: t(suspend ? "suspendHint" : "activateHint", { name: row.name }),
      confirmLabel: t(suspend ? "suspend" : "activate"),
      destructive: suspend,
    });
    if (ok) setPlatformStatus.mutate({ platform: row._id, status: suspend ? "SUSPENDED" : "ACTIVE" });
  };

  const columns: DataColumn<PlatformRow>[] = [
    {
      key: "platform",
      label: t("col.name"),
      primary: true,
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={row.name} src={row.logo?.fileUrl ?? null} shape="rounded" className="size-9" />
          <Link
            href={`/platforms/${row._id}`}
            className="truncate rounded font-medium underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {row.name}
          </Link>
          {internalOnly && <Badge variant="warning">{t("internal")}</Badge>}
        </div>
      ),
    },
    {
      key: "domain",
      label: t("col.domain"),
      render: (row) => (
        <a href={row.url} target="_blank" rel="noopener noreferrer" className="rounded text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
          <LtrText>{row.subdomain}</LtrText>
        </a>
      ),
    },
    { key: "country", label: t("col.country"), render: (row) => row.settings.country?.name ?? <span className="text-muted-foreground">—</span> },
    { key: "currency", label: t("col.currency"), render: (row) => (row.settings.currency ? <LtrText>{row.settings.currency.currencyCode}</LtrText> : <span className="text-muted-foreground">—</span>) },
    {
      key: "owner",
      label: t("col.owner"),
      render: (row) =>
        row.owner ? (
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar name={row.owner.fullname} shape="rounded" className="size-8" />
            <div className="min-w-0">
              <p className="truncate">{row.owner.fullname}</p>
              <p className="truncate text-xs text-muted-foreground">
                <LtrText numeric={!row.owner.email}>{row.owner.email ?? row.owner.phone ?? ""}</LtrText>
              </p>
            </div>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => <Badge variant={row.status === "ACTIVE" ? "success" : "destructive"}>{t(`status.${row.status}`)}</Badge>,
    },
    ...(!internalOnly
      ? [
          {
            key: "internal",
            label: t("col.internal"),
            render: (row: PlatformRow) => (
              <Switch
                checked={Boolean(row.internal)}
                disabled={!canWrite || setInternal.isPending}
                aria-label={t("internalToggle", { name: row.name })}
                onCheckedChange={(checked) => setInternal.mutate({ platform: row._id, internal: Boolean(checked) })}
              />
            ),
          },
        ]
      : []),
    { key: "createdAt", label: t("col.createdAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{moment(row.createdAt)}</span> },
    {
      key: "details",
      label: t("col.details"),
      render: (row) => (
        <Link
          href={`/platforms/${row._id}`}
          aria-label={t("detailsOf", { name: row.name })}
          title={t("details")}
          className="grid size-8 place-items-center rounded-lg text-primary outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconInfoCircle className="size-5" aria-hidden="true" />
        </Link>
      ),
    },
    {
      key: "actions",
      label: t("col.actions"),
      actions: true,
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t("actions", { name: row.name })}
            className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
          >
            <IconDots className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuItem render={<a href={row.url} target="_blank" rel="noopener noreferrer" />}>
              <IconExternalLink />
              {t("open")}
            </DropdownMenuItem>
            {canEnter && (
              <DropdownMenuItem onClick={() => setEntering(row)}>
                <IconShieldLock />
                {t("enter")}
              </DropdownMenuItem>
            )}
            {canWrite && (
              <DropdownMenuItem variant={row.status === "ACTIVE" ? "destructive" : "default"} disabled={setPlatformStatus.isPending} onClick={() => toggle(row)}>
                {row.status === "ACTIVE" ? <IconBan /> : <IconCircleCheck />}
                {t(row.status === "ACTIVE" ? "suspend" : "activate")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t(internalOnly ? "internalTitle" : "title")} subtitle={t(internalOnly ? "internalSubtitle" : "subtitle")} />

      <ListCard
        toolbar={
          <>
            {!internalOnly && (
              <DateRangeFilter
                value={range}
                onChange={(value) => {
                  setRange(value);
                  setPage(1);
                }}
              />
            )}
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
        {actionError && <p className="text-sm text-destructive">{actionError.message}</p>}

        <DataTable
          columns={columns}
          data={platforms.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={platforms.isPending}
          isFetching={platforms.isFetching}
          error={platforms.error}
          onRetry={() => platforms.refetch()}
          dimRow={(row) => row.status === "SUSPENDED"}
          caption={t(internalOnly ? "internalTitle" : "title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconSchool} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t(internalOnly ? "internalEmptyTitle" : "emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {search || range.from || range.to ? t("emptyFiltered") : t(internalOnly ? "internalEmptyHint" : "emptyHint")}
                </p>
              </div>
            </div>
          }
          pagination={platforms.data?.pagination ?? { page, limit: PLATFORMS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>

      <ImpersonateDialog platform={entering} onClose={() => setEntering(null)} />
    </div>
  );
}
