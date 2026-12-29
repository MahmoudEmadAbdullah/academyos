"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconClockExclamation, IconTimeline } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { StatCard } from "@/components/custom/stat-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { DEAL_KINDS, DEAL_STAGES, useCrmPipeline, useCrmTeam, useMoveCrmDeal, type DealKind, type DealStage, type PipelineColumn } from "../_hooks/use-crm";
import { CURRENCY, ErrorAlert } from "./shared";

export function PipelineView() {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { can } = useAdmin();
  const seesAll = can("CRM_TEAM") || can("CRM_ASSIGN");
  const [owner, setOwner] = useState<string | null>(null);
  const [kind, setKind] = useState<DealKind | null>(null);
  const pipeline = useCrmPipeline({ owner, kind });
  const team = useCrmTeam(seesAll);
  const move = useMoveCrmDeal();
  const columns = pipeline.data ?? [];
  const total = columns.reduce((sum, column) => sum + column.amountMinor, 0);
  const weighted = columns.reduce((sum, column) => sum + column.weightedMinor, 0);
  const count = columns.reduce((sum, column) => sum + column.count, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("pipeline.open")} value={format.number(count)} icon={IconTimeline} loading={pipeline.isPending} />
        <StatCard label={t("pipeline.total")} value={money(total, CURRENCY)} icon={IconTimeline} loading={pipeline.isPending} />
        <StatCard label={t("pipeline.weighted")} value={money(weighted, CURRENCY)} hint={t("pipeline.weightedHint")} icon={IconTimeline} loading={pipeline.isPending} />
      </div>

      <div className="flex flex-wrap gap-2">
        {seesAll && (
          <NativeSelect className="h-11 w-auto rounded-xl" value={owner ?? ""} aria-label={t("col.owner")} onChange={(event) => setOwner(event.target.value || null)}>
            <option value="">{t("contacts.anyOwner")}</option>
            <option value="none">{t("unassigned")}</option>
            {(team.data?.reps ?? []).map((rep) => (
              <option key={rep.userId} value={rep.userId}>
                {rep.name}
              </option>
            ))}
          </NativeSelect>
        )}
        <NativeSelect className="h-11 w-auto rounded-xl" value={kind ?? ""} aria-label={t("deals.kind")} onChange={(event) => setKind((event.target.value || null) as DealKind | null)}>
          <option value="">{t("pipeline.anyKind")}</option>
          {DEAL_KINDS.map((value) => (
            <option key={value} value={value}>
              {t(`dealKind.${value}`)}
            </option>
          ))}
        </NativeSelect>
      </div>
      <ErrorAlert error={move.error ?? pipeline.error} />

      {pipeline.isPending ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {DEAL_STAGES.map((stage) => (
            <Skeleton key={stage} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : count === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconBadge icon={IconTimeline} size="lg" />
          <div className="space-y-1">
            <p className="font-medium">{t("pipeline.emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("pipeline.emptyHint")}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {columns.map((column) => (
            <Column key={column.stage} column={column} onMove={(id, stage) => move.mutate({ id, stage })} />
          ))}
        </div>
      )}
    </div>
  );
}

function Column({ column, onMove }: { column: PipelineColumn; onMove: (id: string, stage: DealStage) => void }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border bg-muted/30">
      <header className="space-y-1 border-b px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t(`stage.${column.stage}`)}</h2>
          <span className="text-xs text-muted-foreground tabular-nums">{format.number(column.count)}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {money(column.amountMinor, CURRENCY)}
          {t("sep")}
          {t("pipeline.weightedShort", { value: money(column.weightedMinor, CURRENCY) })}
        </p>
      </header>
      <ul className="space-y-2 p-2">
        {column.deals.map((deal) => (
          <li key={deal.id} className="space-y-2 rounded-xl border bg-card p-3">
            <Link href={`/crm/contacts/${deal.contactId}`} className="block truncate text-sm font-medium hover:underline">
              {deal.contactName || "—"}
            </Link>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Badge variant="muted">{t(`dealKind.${deal.kind}`)}</Badge>
              {deal.amountMinor !== null && <span className="tabular-nums text-foreground">{money(deal.amountMinor, CURRENCY)}</span>}
              {deal.stale && (
                <Badge variant="warning">
                  <IconClockExclamation className="size-3" aria-hidden="true" />
                  {t("pipeline.stale")}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {deal.owner?.name ?? t("unassigned")}
              {deal.expectedCloseAt && `${t("sep")}${t("pipeline.closes", { date: date.short(deal.expectedCloseAt) })}`}
            </p>
            <NativeSelect className="h-7 text-xs" value={deal.stage} aria-label={t("deals.stage")} onChange={(event) => onMove(deal.id, event.target.value as DealStage)}>
              {DEAL_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {t(`stage.${stage}`)}
                </option>
              ))}
            </NativeSelect>
          </li>
        ))}
      </ul>
    </section>
  );
}
