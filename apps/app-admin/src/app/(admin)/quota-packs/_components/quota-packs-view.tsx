"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconAlertCircle, IconPencil, IconSparkles } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { PACK_ENTITLEMENTS, type QuotaPack, useQuotaPacks, useSaveQuotaPack } from "../_hooks/use-quota-packs";
import { QuotaPackDialog } from "./quota-pack-dialog";

export function QuotaPacksView() {
  const t = useTranslations("quotaPacks");
  const locale = useLocale();
  const format = useFormatter();
  const money = useMoneyFormat();
  const { can } = useAdmin();
  const canWrite = can("BILLING_WRITE");

  const packs = useQuotaPacks();
  const save = useSaveQuotaPack();
  const [editing, setEditing] = useState<QuotaPack | null>(null);

  const all = packs.data ?? [];
  const groups = [...PACK_ENTITLEMENTS, ...new Set(all.map((pack) => pack.entitlement).filter((key) => !PACK_ENTITLEMENTS.includes(key as never)))];

  const toggle = (pack: QuotaPack, active: boolean) =>
    save.mutate({ key: pack.key, entitlement: pack.entitlement, name: pack.name, amount: pack.amount, priceMinor: pack.priceMinor, active });

  const columns = (rows: QuotaPack[]): DataColumn<QuotaPack>[] => {
    const live = rows.filter((row) => row.active);
    const unit = (row: QuotaPack) => row.priceMinor / row.amount;
    const best = live.length > 1 ? live.reduce((a, b) => (unit(b) < unit(a) ? b : a)).key : null;

    return [
      {
        key: "name",
        label: t("col.name"),
        primary: true,
        render: (row) => (
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-medium">
              {locale === "en" ? row.name.en : row.name.ar}
              {row.key === best && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{t("best")}</span>}
            </p>
            <p className="text-xs text-muted-foreground" dir={locale === "en" ? "rtl" : "ltr"}>
              {locale === "en" ? row.name.ar : row.name.en}
            </p>
          </div>
        ),
      },
      { key: "amount", label: t("col.amount"), num: true, render: (row) => <span className="font-semibold tabular-nums">{format.number(row.amount)}</span> },
      { key: "price", label: t("col.price"), num: true, render: (row) => <span className="font-semibold tabular-nums">{money(row.priceMinor, "EGP")}</span> },
      {
        key: "rate",
        label: t("col.rate"),
        num: true,
        render: (row) => {
          const per = row.amount >= 1000 ? 1000 : 1;
          return (
            <span className="whitespace-nowrap text-muted-foreground tabular-nums">
              {t("perUnit", { price: money(Math.round(unit(row) * per), "EGP"), per: format.number(per) })}
            </span>
          );
        },
      },
      {
        key: "active",
        label: t("col.active"),
        render: (row) => (
          <Switch
            checked={row.active}
            disabled={!canWrite || save.isPending}
            aria-label={t("activeToggle", { name: row.name.ar })}
            onCheckedChange={(checked) => toggle(row, Boolean(checked))}
          />
        ),
      },
      ...(canWrite
        ? [
            {
              key: "actions",
              label: "",
              actions: true,
              render: (row: QuotaPack) => (
                <Button size="sm" variant="outline" onClick={() => setEditing(row)}>
                  <IconPencil />
                  {t("edit")}
                </Button>
              ),
            },
          ]
        : []),
    ];
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      {save.error && !editing && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{save.error.message}</AlertDescription>
        </Alert>
      )}

      {groups.map((entitlement) => {
        const rows = all.filter((pack) => pack.entitlement === entitlement).sort((a, b) => a.amount - b.amount);
        if (!packs.isPending && rows.length === 0 && !PACK_ENTITLEMENTS.includes(entitlement as never)) return null;
        return (
          <ListCard
            key={entitlement}
            toolbar={
              <div className="space-y-0.5">
                <h2 className="font-semibold">{t.has(`entitlement.${entitlement}`) ? t(`entitlement.${entitlement}`) : entitlement}</h2>
                {t.has(`entitlementHint.${entitlement}`) && <p className="text-sm text-muted-foreground">{t(`entitlementHint.${entitlement}`)}</p>}
              </div>
            }
          >
            <DataTable
              columns={columns(rows)}
              data={rows}
              rowKey={(row) => row.key}
              isLoading={packs.isPending}
              isFetching={packs.isFetching}
              error={packs.error}
              onRetry={() => packs.refetch()}
              dimRow={(row) => !row.active}
              skeletonRows={3}
              caption={t.has(`entitlement.${entitlement}`) ? t(`entitlement.${entitlement}`) : entitlement}
              emptyState={
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <IconBadge icon={IconSparkles} size="lg" />
                  <p className="max-w-sm text-sm text-muted-foreground">{t("empty")}</p>
                </div>
              }
            />
          </ListCard>
        );
      })}

      <QuotaPackDialog target={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
