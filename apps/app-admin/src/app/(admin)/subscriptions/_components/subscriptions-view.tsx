"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconClockHour4, IconCreditCard, IconCrown, IconDots, IconHourglassEmpty, IconRosetteDiscountCheck } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { SUBSCRIPTIONS_PAGE_SIZE, SUBSCRIPTION_FILTERS, type SubscriptionFilter, type SubscriptionRow, type SubscriptionState, useSubscriptions } from "../_hooks/use-subscriptions";
import { GrantDialog } from "./grant-dialog";

const STATE_BADGE: Record<SubscriptionState, "success" | "default" | "destructive"> = { paid: "success", trial: "default", expired: "destructive" };

export function SubscriptionsView() {
  const t = useTranslations("subscriptions");
  const format = useFormatter();
  const date = useDateFormat();
  const arabic = useLocale().startsWith("ar");
  const { can } = useAdmin();

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<SubscriptionFilter | null>(null);
  const [search, setSearch] = useState("");
  const [granting, setGranting] = useState<SubscriptionRow | null>(null);

  const subscriptions = useSubscriptions(page, filter, search);
  const counts = subscriptions.data?.counts;
  const canWrite = can("BILLING_WRITE");
  const number = (value: number | undefined) => format.number(value ?? 0);

  const planLabel = (row: SubscriptionRow) => {
    const { ar, en } = row.planName;
    if (!ar && !en) return row.planKey;
    return ar && en && ar !== en ? (arabic ? `${ar} - ${en}` : `${en} - ${ar}`) : ar || en;
  };

  const columns: DataColumn<SubscriptionRow>[] = [
    {
      key: "platform",
      label: t("col.platform"),
      primary: true,
      render: (row) =>
        row.platform ? (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.platform.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              <LtrText>{row.platform.subdomain}</LtrText>
            </p>
          </div>
        ) : (
          <span className="text-muted-foreground">{t("deletedPlatform")}</span>
        ),
    },
    {
      key: "owner",
      label: t("col.owner"),
      render: (row) =>
        row.platform?.owner ? (
          <div className="min-w-0">
            <p className="truncate">{row.platform.owner.fullname}</p>
            <p className="truncate text-xs text-muted-foreground">
              <LtrText numeric={!row.platform.owner.email}>{row.platform.owner.email ?? row.platform.owner.phone ?? ""}</LtrText>
            </p>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "plan",
      label: t("col.plan"),
      render: (row) => (
        <div>
          <p className="font-medium">{planLabel(row)}</p>
          <p className="text-xs text-muted-foreground">{row.period ? t(`period.${row.period}`) : t("period.trial")}</p>
        </div>
      ),
    },
    {
      key: "state",
      label: t("col.state"),
      render: (row) => (
        <Badge variant={STATE_BADGE[row.state] ?? "muted"}>
          {row.state !== "expired" && <BadgeDot />}
          {t(`state.${row.state}`)}
        </Badge>
      ),
    },
    { key: "startsAt", label: t("col.startsAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{date.long(row.startsAt)}</span> },
    {
      key: "endsAt",
      label: t("col.endsAt"),
      render: (row) => (
        <div className="whitespace-nowrap">
          <p>{date.long(row.endsAt)}</p>
          <p className={cn("text-xs", row.state === "expired" ? "text-destructive" : row.state === "paid" && row.daysLeft <= 7 ? "text-warning" : "text-muted-foreground")}>
            {row.state === "expired" ? t("ended") : t("daysLeft", { count: row.daysLeft })}
          </p>
        </div>
      ),
    },
    {
      key: "autoRenew",
      label: t("col.autoRenew"),
      render: (row) => (row.period ? <span className={row.autoRenew ? "" : "text-muted-foreground"}>{t(row.autoRenew ? "renewOn" : "renewOff")}</span> : <span className="text-muted-foreground">—</span>),
    },
    {
      key: "source",
      label: t("col.source"),
      render: (row) => <span className="text-muted-foreground">{["system", "admin", "owner", "renewal"].includes(row.source) ? t(`source.${row.source}`) : row.source}</span>,
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: SubscriptionRow) =>
              row.platform ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={t("actions", { name: row.platform.name })}
                    className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                  >
                    <IconDots className="size-5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-44">
                    <DropdownMenuItem onClick={() => setGranting(row)}>
                      <IconCrown />
                      {t("grant.action")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("stat.paid")} value={number(counts?.paid)} hint={t("stat.paidHint")} icon={IconRosetteDiscountCheck} loading={subscriptions.isPending} />
        <StatCard label={t("stat.trial")} value={number(counts?.trial)} hint={t("stat.trialHint")} icon={IconHourglassEmpty} loading={subscriptions.isPending} />
        <StatCard
          label={t("stat.expiring")}
          value={number(counts?.expiring)}
          hint={t("stat.expiringHint")}
          icon={IconClockHour4}
          tone={counts?.expiring ? "warning" : "default"}
          loading={subscriptions.isPending}
        />
        <StatCard
          label={t("stat.expired")}
          value={number(counts?.expired)}
          hint={t("stat.expiredHint")}
          icon={IconCreditCard}
          tone={counts?.expired ? "danger" : "default"}
          loading={subscriptions.isPending}
        />
      </section>

      <ListCard
        toolbar={
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterLabel")}>
              {([null, ...SUBSCRIPTION_FILTERS] as const).map((option) => (
                <button
                  key={option ?? "all"}
                  type="button"
                  aria-pressed={filter === option}
                  onClick={() => {
                    setFilter(option);
                    setPage(1);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    filter === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`filter.${option ?? "all"}`)}
                  {counts && (
                    <span className={cn("rounded-full px-1.5 text-xs tabular-nums", filter === option ? "bg-white/20" : "bg-muted")}>{counts[option ?? "all"]}</span>
                  )}
                </button>
              ))}
            </div>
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
          data={subscriptions.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={subscriptions.isPending}
          isFetching={subscriptions.isFetching}
          error={subscriptions.error}
          onRetry={() => subscriptions.refetch()}
          dimRow={(row) => row.state === "expired"}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconCrown} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{filter || search ? t("emptyFiltered") : t("emptyHint")}</p>
              </div>
            </div>
          }
          pagination={subscriptions.data?.pagination ?? { page, limit: SUBSCRIPTIONS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>

      <GrantDialog target={granting} onClose={() => setGranting(null)} />
    </div>
  );
}
