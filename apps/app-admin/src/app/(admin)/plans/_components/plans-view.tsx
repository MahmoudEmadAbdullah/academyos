"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCreditCard, IconEye, IconEyeOff, IconPlus, IconStack2, IconUsers } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type Plan, usePlanActions, usePlans } from "../_hooks/use-plans";
import { CreatePlanDialog } from "./create-plan-dialog";
import { PlanCard } from "./plan-card";
import { PlanEditor } from "./plan-editor";

const FILTERS = ["visible", "hidden", "paid", "trial"] as const;
type Filter = (typeof FILTERS)[number];

const MATCH: Record<Filter, (plan: Plan) => boolean> = {
  visible: (plan) => plan.kind === "PAID" && plan.visible,
  hidden: (plan) => plan.kind === "PAID" && !plan.visible,
  paid: (plan) => plan.kind === "PAID",
  trial: (plan) => plan.kind === "TRIAL",
};

export function PlansView() {
  const t = useTranslations("plans");
  const format = useFormatter();
  const { can } = useAdmin();
  const canWrite = can("BILLING_WRITE");

  const [filter, setFilter] = useState<Filter | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const query = usePlans();
  const { update, swap } = usePlanActions();
  const plans = query.data?.plans ?? [];
  const busy = update.isPending || swap.isPending;

  const needle = search.trim().toLowerCase();
  const shown = plans.filter(
    (plan) => (!filter || MATCH[filter](plan)) && (!needle || [plan.key, plan.name.ar, plan.name.en].some((text) => text.toLowerCase().includes(needle))),
  );
  const narrowed = Boolean(filter || needle);
  const count = (key: Filter) => plans.filter(MATCH[key]).length;
  const subscribers = plans.reduce((sum, plan) => sum + (plan.subscribers ?? 0), 0);
  const number = (value: number) => format.number(value);

  const move = (plan: Plan, by: -1 | 1) => {
    const neighbour = plans[plans.indexOf(plan) + by];
    if (neighbour) swap.mutate([plan, neighbour]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          canWrite && (
            <Button size="lg" className="h-11" disabled={!plans.length} onClick={() => setCreating(true)}>
              <IconPlus data-icon="inline-start" />
              {t("add")}
            </Button>
          )
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label={t("stat.total")} value={number(plans.length)} icon={IconStack2} loading={query.isPending} />
        <StatCard label={t("stat.visible")} value={number(count("visible"))} icon={IconEye} loading={query.isPending} />
        <StatCard label={t("stat.hidden")} value={number(count("hidden"))} icon={IconEyeOff} loading={query.isPending} />
        <StatCard label={t("stat.paid")} value={number(count("paid"))} icon={IconCreditCard} loading={query.isPending} />
        <StatCard label={t("stat.subscribers")} value={number(subscribers)} hint={t("stat.subscribersHint")} icon={IconUsers} loading={query.isPending} />
      </section>

      <section className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 md:p-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterLabel")}>
          {([null, ...FILTERS] as const).map((option) => (
            <button
              key={option ?? "all"}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                filter === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`filter.${option ?? "all"}`)}
              {query.data && (
                <span className={cn("rounded-full px-1.5 text-xs tabular-nums", filter === option ? "bg-white/20" : "bg-muted")}>
                  {option ? count(option) : plans.length}
                </span>
              )}
            </button>
          ))}
        </div>
        <ToolbarSearch value={search} onValueChange={setSearch} placeholder={t("searchPlaceholder")} />
      </section>

      {(update.error ?? swap.error) && <p className="text-sm text-destructive">{(update.error ?? swap.error)?.message}</p>}

      {query.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-[28rem] rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <section className="rounded-2xl border bg-card">
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconAlertTriangle} size="lg" />
            <p className="font-medium">{t("errorTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{query.error.message}</p>
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>
              {t("retry")}
            </Button>
          </div>
        </section>
      ) : shown.length === 0 ? (
        <section className="rounded-2xl border bg-card">
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconStack2} size="lg" />
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyFiltered")}</p>
          </div>
        </section>
      ) : (
        <div className={cn("grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-4", query.isFetching && "opacity-70 transition-opacity")}>
          {shown.map((plan) => (
            <PlanCard
              key={plan.key}
              plan={plan}
              position={plans.indexOf(plan) + 1}
              count={narrowed ? 0 : plans.length}
              editable={canWrite}
              busy={busy || narrowed}
              onEdit={() => setEditing(plan.key)}
              onToggleVisible={() => update.mutate({ key: plan.key, visible: !plan.visible })}
              onToggleRecommended={() => update.mutate({ key: plan.key, recommended: !plan.recommended })}
              onMove={(by) => move(plan, by)}
            />
          ))}
        </div>
      )}

      <PlanEditor plan={plans.find((plan) => plan.key === editing) ?? null} groups={query.data?.groups ?? []} onClose={() => setEditing(null)} />
      <CreatePlanDialog open={creating} plans={plans} onClose={() => setCreating(false)} />
    </div>
  );
}
