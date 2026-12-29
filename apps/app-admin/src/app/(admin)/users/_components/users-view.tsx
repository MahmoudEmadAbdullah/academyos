"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconDots, IconMail, IconPhone, IconRadar2, IconUsers, IconWallet } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { type DateRange, DateRangeFilter } from "@/components/custom/date-range-filter";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type ListedUser, USERS_PAGE_SIZE, useUsers, useSetUserInternal } from "../_hooks/use-users";
import { AddBalanceDialog } from "./add-balance-dialog";
import { UserDetailsSheet } from "./user-details-sheet";
import { UtmDialog } from "./utm-dialog";

export function UsersView({ internalOnly = false }: { internalOnly?: boolean }) {
  const t = useTranslations("users");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { can } = useAdmin();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRange>({ from: "", to: "" });
  const [crediting, setCrediting] = useState<ListedUser | null>(null);
  const [tracing, setTracing] = useState<ListedUser | null>(null);
  const [viewing, setViewing] = useState<ListedUser | null>(null);

  const users = useUsers(page, search, range, internalOnly);
  const setInternal = useSetUserInternal();
  const canMark = can("USERS_WRITE");
  const seesBalance = can("BILLING_READ");
  const canCredit = can("BILLING_WRITE");

  const moment = (value: string | null) =>
    value ? format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" }) : "—";

  const method = (row: ListedUser) => (row.provider ? row.provider : row.phone && !row.email ? "phone" : row.email && !row.phone ? "email" : row.phoneVerified ? "phone" : "email");

  const columns: DataColumn<ListedUser>[] = [
    {
      key: "user",
      label: t("col.user"),
      primary: true,
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={row.fullname} src={row.avatarUrl} shape="rounded" className="size-8" />
          <button
            type="button"
            onClick={() => setViewing(row)}
            className="truncate rounded font-medium text-start underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {row.fullname}
          </button>
        </div>
      ),
    },
    {
      key: "type",
      label: t("col.type"),
      render: (row) =>
        row.isAdmin ? (
          <Badge variant="warning">{t("type.admin")}</Badge>
        ) : row.platforms > 0 ? (
          <Badge>{t("type.owner", { count: row.platforms })}</Badge>
        ) : (
          <span className="text-muted-foreground">{t("type.user")}</span>
        ),
    },
    {
      key: "email",
      label: t("col.email"),
      render: (row) =>
        row.email ? (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <IconMail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <LtrText>{row.email}</LtrText>
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "phone",
      label: t("col.phone"),
      render: (row) =>
        row.phone ? (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <IconPhone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <LtrText numeric>{row.phone}</LtrText>
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "method",
      label: t("col.method"),
      render: (row) => {
        const key = method(row);
        return (
          <div className="space-y-1">
            <Badge variant={key === "phone" ? "success" : key === "email" ? "default" : "muted"}>
              {["phone", "email", "google", "facebook", "github"].includes(key) ? t(`method.${key}`) : key}
            </Badge>
            {row.registerSource && (
              <p className="text-xs text-muted-foreground">{["web", "mobile"].includes(row.registerSource) ? t(`platform.${row.registerSource}`) : row.registerSource}</p>
            )}
          </div>
        );
      },
    },
    {
      key: "verified",
      label: t("col.verified"),
      render: (row) => {
        const verified = row.emailVerified || row.phoneVerified;
        return (
          <Badge variant={verified ? "success" : "muted"}>
            <BadgeDot />
            {verified ? t("verified") : t("unverified")}
          </Badge>
        );
      },
    },
    {
      key: "blocked",
      label: t("col.status"),
      render: (row) => <Badge variant={row.blocked ? "destructive" : "success"}>{row.blocked ? t("blocked") : t("notBlocked")}</Badge>,
    },
    ...(!internalOnly
      ? [
          {
            key: "internal",
            label: t("col.internal"),
            render: (row: ListedUser) => (
              <Switch
                checked={row.internal}
                disabled={!canMark || setInternal.isPending}
                aria-label={t("internalToggle", { name: row.fullname })}
                onCheckedChange={(checked) => setInternal.mutate({ user: row._id, internal: Boolean(checked) })}
              />
            ),
          },
        ]
      : []),
    { key: "createdAt", label: t("col.createdAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{moment(row.createdAt)}</span> },
    ...(seesBalance
      ? [
          {
            key: "wallet",
            label: t("col.wallet"),
            render: (row: ListedUser) => <span className="whitespace-nowrap font-medium tabular-nums">{money(row.balanceMinor ?? 0, "EGP")}</span>,
          },
        ]
      : []),
    { key: "lastSeen", label: t("col.lastSeen"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{moment(row.lastSeen)}</span> },
    {
      key: "utm",
      label: t("col.utm"),
      render: (row) => {
        const tracked = Boolean(row.utm && Object.values(row.utm).some(Boolean));
        return (
          <button
            type="button"
            aria-label={t("utm.open", { name: row.fullname })}
            title={t("utm.title")}
            onClick={() => setTracing(row)}
            className={cn(
              "grid size-8 place-items-center rounded-lg outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              tracked ? "text-primary" : "text-muted-foreground/60 hover:text-foreground",
            )}
          >
            <IconRadar2 className="size-5" aria-hidden="true" />
          </button>
        );
      },
    },
    ...(canCredit
      ? [
          {
            key: "actions",
            label: t("col.actions"),
            actions: true,
            render: (row: ListedUser) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("actions", { name: row.fullname })}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                  <DropdownMenuItem onClick={() => setCrediting(row)}>
                    <IconWallet />
                    {t("balance.action")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t(internalOnly ? "internalTitle" : "title")} subtitle={t(internalOnly ? "internalSubtitle" : "subtitle")} />

      {setInternal.error && (
        <p className="text-sm text-destructive" role="alert">
          {setInternal.error.message}
        </p>
      )}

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
          data={users.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={users.isPending}
          isFetching={users.isFetching}
          error={users.error}
          onRetry={() => users.refetch()}
          caption={t(internalOnly ? "internalTitle" : "title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconUsers} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t(internalOnly ? "internalEmptyTitle" : "emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{search || range.from || range.to ? t("emptyFiltered") : t(internalOnly ? "internalEmptyHint" : "emptyHint")}</p>
              </div>
            </div>
          }
          pagination={users.data?.pagination ?? { page, limit: USERS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>

      <AddBalanceDialog user={crediting} onClose={() => setCrediting(null)} />
      <UtmDialog user={tracing} onClose={() => setTracing(null)} />
      <UserDetailsSheet user={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
