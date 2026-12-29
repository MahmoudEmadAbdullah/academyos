"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAffiliate, IconAlertCircle, IconCash, IconLink, IconUserPlus } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type AffiliateProgram, percentOf, useAffiliateActions } from "../_hooks/use-affiliate";
import { CURRENCY } from "./affiliate-view";
import { TermsDialog } from "./terms-dialog";

export function JoinPanel({ program }: { program: AffiliateProgram }) {
  const t = useTranslations("affiliate");
  const money = useMoneyFormat();
  const { join } = useAffiliateActions();
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const rate = percentOf(program.rateBps);
  const steps = [
    { key: "share", icon: IconLink, text: t("join.steps.share", { days: program.cookieDays }) },
    { key: "signup", icon: IconUserPlus, text: t("join.steps.signup", { rate }) },
    { key: "earn", icon: IconCash, text: t("join.steps.earn", { days: program.holdDays, min: money(program.minPayoutMinor, CURRENCY) }) },
  ] as const;

  return (
    <section className="space-y-6 rounded-3xl border bg-gradient-to-b from-secondary/60 to-transparent p-5 sm:p-8">
      <div className="flex flex-wrap items-start gap-4">
        <IconBadge icon={IconAffiliate} size="lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-xl font-semibold">{t("join.title", { rate })}</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("join.body")}</p>
        </div>
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {steps.map((step) => (
          <li key={step.key} className="flex items-start gap-3 rounded-2xl border bg-card p-4">
            <IconBadge icon={step.icon} size="md" />
            <p className="text-sm">{step.text}</p>
          </li>
        ))}
      </ol>

      {!program.enabled ? (
        <Alert>
          <IconAlertCircle />
          <AlertDescription>{t("join.closed")}</AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          <label className="flex items-start gap-3 text-sm">
            <Checkbox checked={agreed} onCheckedChange={(value) => setAgreed(Boolean(value))} className="mt-0.5" />
            <span>
              {t("join.agree")}{" "}
              <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={() => setTermsOpen(true)}>
                {t("join.terms")}
              </button>
            </span>
          </label>

          {join.error && (
            <Alert variant="destructive">
              <IconAlertCircle />
              <AlertDescription>{join.error.message}</AlertDescription>
            </Alert>
          )}

          <Button size="lg" disabled={!agreed || join.isPending} onClick={() => join.mutate()}>
            {join.isPending && <Spinner />}
            {t("join.submit")}
          </Button>
        </div>
      )}

      <TermsDialog open={termsOpen} onClose={() => setTermsOpen(false)} />
    </section>
  );
}
