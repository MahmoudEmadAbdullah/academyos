"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconDots, IconPencil, IconPlus, IconTicket, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { usePlans } from "../../plans/_hooks/use-plans";
import { PROMO_CODES_PAGE_SIZE, PROMO_STATES, type PromoCode, type PromoState, usePromoCodeActions, usePromoCodes } from "../_hooks/use-promo-codes";
import { PromoCodeDialog } from "./promo-code-dialog";

const STATE_BADGE: Record<PromoState, "success" | "default" | "warning" | "destructive" | "muted"> = {
  ACTIVE: "success",
  SCHEDULED: "default",
  EXPIRED: "destructive",
  EXHAUSTED: "warning",
  INACTIVE: "muted",
};

export function PromoCodesView() {
  const t = useTranslations("promoCodes");
  const format = useFormatter();
  const date = useDateFormat();
  const money = useMoneyFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();

  const [page, setPage] = useState(1);
  const [state, setState] = useState<PromoState | null>(null);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<{ open: boolean; target: PromoCode | null }>({ open: false, target: null });

  const promoCodes = usePromoCodes(page, state, search);
  const plans = usePlans();
  const { setActive, remove } = usePromoCodeActions();
  const canWrite = can("BILLING_WRITE");
  const actionError = setActive.error ?? remove.error;

  const planName = (key: string) => {
    const plan = plans.data?.plans.find((entry) => entry.key === key);
    return plan ? `${plan.name.ar} - ${plan.name.en}` : key;
  };

  const removeRow = async (row: PromoCode) => {
    const ok = await confirm({ title: t("removeTitle"), description: t("removeHint", { code: row.code }), confirmLabel: t("remove"), destructive: true });
    if (ok) remove.mutate(row._id);
  };

  const columns: DataColumn<PromoCode>[] = [
    {
      key: "code",
      label: t("col.code"),
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <span className="rounded-md border border-dashed border-primary/40 bg-primary/5 px-2 py-0.5 font-mono text-sm font-medium tracking-wider text-primary" dir="ltr">
            {row.code}
          </span>
          <CopyButton value={row.code} />
        </div>
      ),
    },
    {
      key: "description",
      label: t("col.description"),
      render: (row) => <span className="line-clamp-2 block w-48 text-muted-foreground">{row.description || "—"}</span>,
    },
    {
      key: "value",
      label: t("col.value"),
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-medium tabular-nums">{row.kind === "PERCENT" ? format.number(row.value / 100, { style: "percent" }) : money(row.value, "EGP")}</p>
          <p className="text-xs text-muted-foreground">{t(`kind.${row.kind}`)}</p>
        </div>
      ),
    },
    {
      key: "plans",
      label: t("col.plans"),
      render: (row) =>
        row.plans.length === 0 ? (
          <span className="whitespace-nowrap text-muted-foreground">{t("allPlans")}</span>
        ) : (
          <div className="flex max-w-52 flex-wrap gap-1">
            {row.plans.map((key) => (
              <Badge key={key} variant="muted">
                {planName(key)}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      key: "periods",
      label: t("col.periods"),
      render: (row) =>
        row.periods.length === 0 ? <span className="whitespace-nowrap text-muted-foreground">{t("allPeriods")}</span> : <span className="whitespace-nowrap">{row.periods.map((period) => t(`period.${period}`)).join(" · ")}</span>,
    },
    {
      key: "usage",
      label: t("col.usage"),
      render: (row) => (
        <span className={cn("whitespace-nowrap tabular-nums", row.state === "EXHAUSTED" && "text-warning")} dir="ltr">
          {format.number(row.usedCount)} / {row.maxUses === null ? "∞" : format.number(row.maxUses)}
        </span>
      ),
    },
    { key: "startsAt", label: t("col.startsAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{row.startsAt ? date.long(row.startsAt) : t("noStart")}</span> },
    { key: "endsAt", label: t("col.endsAt"), render: (row) => <span className="whitespace-nowrap text-muted-foreground">{row.endsAt ? date.long(row.endsAt) : t("noEnd")}</span> },
    {
      key: "active",
      label: t("col.active"),
      render: (row) => (
        <Switch
          checked={row.active}
          disabled={!canWrite || setActive.isPending}
          aria-label={t("activeToggle", { code: row.code })}
          onCheckedChange={(checked) => setActive.mutate({ id: row._id, active: Boolean(checked) })}
        />
      ),
    },
    {
      key: "state",
      label: t("col.state"),
      render: (row) => (
        <Badge variant={STATE_BADGE[row.state] ?? "muted"}>
          {row.state === "ACTIVE" && <BadgeDot />}
          {t(`state.${row.state}`)}
        </Badge>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: PromoCode) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("actions", { code: row.code })}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                  <DropdownMenuItem onClick={() => setDialog({ open: true, target: row })}>
                    <IconPencil />
                    {t("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => removeRow(row)}>
                    <IconTrash />
                    {t("remove")}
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
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          canWrite && (
            <Button onClick={() => setDialog({ open: true, target: null })}>
              <IconPlus />
              {t("add")}
            </Button>
          )
        }
      />

      {actionError && (
        <p className="text-sm text-destructive" role="alert">
          {actionError.message}
        </p>
      )}

      <ListCard
        toolbar={
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterLabel")}>
              {([null, ...PROMO_STATES] as const).map((option) => (
                <button
                  key={option ?? "all"}
                  type="button"
                  aria-pressed={state === option}
                  onClick={() => {
                    setState(option);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    state === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option ? t(`state.${option}`) : t("all")}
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
          data={promoCodes.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={promoCodes.isPending}
          isFetching={promoCodes.isFetching}
          error={promoCodes.error}
          onRetry={() => promoCodes.refetch()}
          dimRow={(row) => row.state !== "ACTIVE" && row.state !== "SCHEDULED"}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconTicket} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{state || search ? t("emptyFiltered") : t("emptyHint")}</p>
              </div>
            </div>
          }
          pagination={promoCodes.data?.pagination ?? { page, limit: PROMO_CODES_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>

      <PromoCodeDialog open={dialog.open} target={dialog.target} onClose={() => setDialog({ open: false, target: null })} />
    </div>
  );
}
