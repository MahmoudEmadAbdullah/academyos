"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  IconAlertCircle,
  IconCircleCheck,
  IconFileText,
} from "@easy-edu/icons";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  AFFILIATE_LIMITS,
  type AffiliateProgram,
  useAffiliateProgram,
  useSaveAffiliateProgram,
} from "../_hooks/use-affiliates";

export function SettingsView() {
  const program = useAffiliateProgram();
  if (program.isPending)
    return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (program.error) {
    return (
      <Alert variant="destructive">
        <IconAlertCircle />
        <AlertDescription>{program.error.message}</AlertDescription>
      </Alert>
    );
  }
  return (
    <SettingsForm
      key={program.data.updatedAt ?? "seed"}
      program={program.data}
    />
  );
}

function SettingsForm({ program }: { program: AffiliateProgram }) {
  const t = useTranslations("affiliates");
  const { can } = useAdmin();
  const save = useSaveAffiliateProgram();
  const editable = can("AFFILIATES_WRITE");

  const [enabled, setEnabled] = useState(program.enabled);
  const [rate, setRate] = useState(String(program.rateBps / 100));
  const [holdDays, setHoldDays] = useState(String(program.holdDays));
  const [minPayout, setMinPayout] = useState(
    String(program.minPayoutMinor / 100),
  );
  const [cookieDays, setCookieDays] = useState(String(program.cookieDays));

  const rateBps = Math.round(Number(rate) * 100);
  const minPayoutMinor = toMinor(minPayout);
  const int = (value: string, min: number, max: number) =>
    /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
  const valid =
    Number.isFinite(rateBps) &&
    rateBps >= 0 &&
    rateBps <= AFFILIATE_LIMITS.rateBpsMax &&
    int(holdDays, 0, AFFILIATE_LIMITS.holdDaysMax) &&
    minPayoutMinor !== null &&
    minPayoutMinor >= 100 &&
    int(cookieDays, 1, AFFILIATE_LIMITS.cookieDaysMax);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid || minPayoutMinor === null) return;
    save.mutate({
      input: {
        enabled,
        rateBps,
        holdDays: Number(holdDays),
        minPayoutMinor,
        cookieDays: Number(cookieDays),
      },
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-4 py-3">
        <IconFileText
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          {t("settings.termsNote")}
        </p>
        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={<Link href="/legal/affiliate" />}
        >
          {t("settings.openTerms")}
        </Button>
      </div>

      <div className="rounded-2xl border bg-card">
        <label className="flex items-center justify-between gap-4 border-b p-4 sm:px-5">
          <span className="space-y-0.5">
            <span className="block font-medium">{t("settings.enabled")}</span>
            <span className="block text-sm text-muted-foreground">
              {t("settings.enabledHint")}
            </span>
          </span>
          <Switch
            checked={enabled}
            disabled={!editable}
            onCheckedChange={(value) => setEnabled(Boolean(value))}
          />
        </label>

        <FieldGroup className="p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field>
              <FieldLabel htmlFor="program-rate">
                {t("settings.rate")}
              </FieldLabel>
              <Input
                id="program-rate"
                dir="ltr"
                inputMode="decimal"
                disabled={!editable}
                value={rate}
                onChange={(event) => setRate(event.target.value)}
              />
              <FieldDescription>{t("settings.rateHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="program-hold">
                {t("settings.holdDays")}
              </FieldLabel>
              <Input
                id="program-hold"
                dir="ltr"
                inputMode="numeric"
                disabled={!editable}
                value={holdDays}
                onChange={(event) => setHoldDays(event.target.value)}
              />
              <FieldDescription>{t("settings.holdHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="program-min">
                {t("settings.minPayout")}
              </FieldLabel>
              <Input
                id="program-min"
                dir="ltr"
                inputMode="decimal"
                disabled={!editable}
                value={minPayout}
                onChange={(event) => setMinPayout(event.target.value)}
              />
              <FieldDescription>{t("settings.minPayoutHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="program-cookie">
                {t("settings.cookieDays")}
              </FieldLabel>
              <Input
                id="program-cookie"
                dir="ltr"
                inputMode="numeric"
                disabled={!editable}
                value={cookieDays}
                onChange={(event) => setCookieDays(event.target.value)}
              />
              <FieldDescription>{t("settings.cookieHint")}</FieldDescription>
            </Field>
          </div>

          {save.error && (
            <Alert variant="destructive">
              <IconAlertCircle />
              <AlertDescription>{save.error.message}</AlertDescription>
            </Alert>
          )}

          {editable && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              {save.isSuccess && (
                <p className="flex items-center gap-2 text-sm text-success">
                  <IconCircleCheck className="size-4" aria-hidden="true" />
                  {save.data.message}
                </p>
              )}
              <Button type="submit" disabled={!valid || save.isPending}>
                {save.isPending && <Spinner />}
                {t("settings.save")}
              </Button>
            </div>
          )}
        </FieldGroup>
      </div>
    </form>
  );
}
