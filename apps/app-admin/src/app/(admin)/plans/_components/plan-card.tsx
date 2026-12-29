"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconCheck, IconDots, IconEye, IconEyeOff, IconMinus, IconPencil, IconStar, IconStarOff } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type Plan, saving } from "../_hooks/use-plans";

export function PlanCard({
  plan,
  position,
  count,
  editable,
  busy,
  onEdit,
  onToggleVisible,
  onToggleRecommended,
  onMove,
}: {
  plan: Plan;
  position: number;
  count: number;
  editable: boolean;
  busy: boolean;
  onEdit: () => void;
  onToggleVisible: () => void;
  onToggleRecommended: () => void;
  onMove: (by: -1 | 1) => void;
}) {
  const t = useTranslations("plans");
  const format = useFormatter();
  const money = useMoneyFormat();
  const arabic = useLocale().startsWith("ar");
  const pick = (text: { ar: string; en: string }) => (arabic ? text.ar || text.en : text.en || text.ar);

  const numbers = plan.entitlements.filter((item) => item.kind !== "FEATURE");
  const features = plan.entitlements.filter((item) => item.kind === "FEATURE");
  const value = (limit: number | null) => (limit === null ? "—" : limit < 0 ? t("unlimited") : format.number(limit));

  return (
    <article className={cn("flex flex-col rounded-2xl border bg-card", plan.recommended && "border-primary/50", !plan.visible && "opacity-80")}>
      <header className="space-y-3 border-b p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">
              {plan.name.ar} - {plan.name.en}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span className="tabular-nums">#{format.number(position)}</span>
              <LtrText className="font-mono">{plan.key}</LtrText>
            </p>
          </div>

          {editable && (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t("actions", { name: pick(plan.name) })}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
              >
                <IconDots className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                <DropdownMenuItem onClick={onEdit}>
                  <IconPencil />
                  {t("edit")}
                </DropdownMenuItem>
                {plan.kind === "PAID" && (
                  <>
                    <DropdownMenuItem disabled={busy} onClick={onToggleVisible}>
                      {plan.visible ? <IconEyeOff /> : <IconEye />}
                      {t(plan.visible ? "hide" : "show")}
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={busy} onClick={onToggleRecommended}>
                      {plan.recommended ? <IconStarOff /> : <IconStar />}
                      {t(plan.recommended ? "unrecommend" : "recommend")}
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem disabled={busy || position <= 1} onClick={() => onMove(-1)}>
                  <IconArrowUp />
                  {t("moveUp")}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={busy || position >= count} onClick={() => onMove(1)}>
                  <IconArrowDown />
                  {t("moveDown")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant={plan.kind === "PAID" ? "default" : "muted"}>{t(`kind.${plan.kind}`)}</Badge>
          {plan.kind === "PAID" && <Badge variant={plan.visible ? "success" : "warning"}>{t(plan.visible ? "visible" : "hidden")}</Badge>}
          {plan.recommended && <Badge variant="default">{t("recommended")}</Badge>}
        </div>

        {plan.prices ? (
          <div>
            <p className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-2xl font-bold tabular-nums">{format.number(plan.prices.monthly / 100, { maximumFractionDigits: 2 })}</span>
              <span className="text-sm text-primary">{t("perMonth")}</span>
            </p>
            <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {(["quarterly", "yearly"] as const).map((period) => {
                const off = saving(plan.prices!, period);
                return (
                  <span key={period} className="rounded-full border px-2.5 py-1 text-muted-foreground">
                    {t(`period.${period}`)} <span className="font-medium tabular-nums text-foreground">{money(plan.prices![period], "EGP")}</span>
                    {off !== null && <span className="ms-1.5 text-success">−{format.number(off, { style: "percent", maximumFractionDigits: 0 })}</span>}
                  </span>
                );
              })}
            </p>
          </div>
        ) : (
          <p className="text-2xl font-bold">{t("free")}</p>
        )}

        <p className="text-sm text-muted-foreground">{t("subscribers", { count: plan.subscribers ?? 0 })}</p>
      </header>

      <div className="flex-1 space-y-4 p-5">
        <dl className="grid grid-cols-2 gap-2">
          {numbers.map((item) => (
            <div key={item.key} className="rounded-xl border px-3 py-2">
              <dt className="truncate text-xs text-muted-foreground" title={pick(item.label)}>
                {pick(item.label)}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums">{value(item.limit)}</dd>
            </div>
          ))}
        </dl>

        <ul className="space-y-1.5 text-sm">
          {features.map((item) => (
            <li key={item.key} className={cn("flex items-center gap-2", !item.enabled && "text-muted-foreground")}>
              {item.enabled ? <IconCheck className="size-4 shrink-0 text-success" aria-hidden="true" /> : <IconMinus className="size-4 shrink-0" aria-hidden="true" />}
              <span className="min-w-0 truncate">{pick(item.label)}</span>
              <span className="sr-only">{t(item.enabled ? "featureOn" : "featureOff")}</span>
            </li>
          ))}
        </ul>
      </div>

      {editable && (
        <footer className="border-t p-4">
          <Button variant="secondary" className="w-full" onClick={onEdit}>
            <IconPencil data-icon="inline-start" />
            {t("edit")}
          </Button>
        </footer>
      )}
    </article>
  );
}
