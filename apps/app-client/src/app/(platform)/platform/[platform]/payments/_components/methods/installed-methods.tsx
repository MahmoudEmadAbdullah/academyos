"use client";

import { useTranslations } from "next-intl";
import { IconAdjustments, IconCreditCard } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import type { PaymentInstallation, PaymentProvider } from "@/lib/types/commerce";

import { ProviderMark } from "../provider-mark";
import { InstallationStatus } from "./installation-status";

type Row = { provider: PaymentProvider; installation: PaymentInstallation };

export function InstalledMethods({
  rows,
  onConfigure,
  onToggle,
  togglePending,
  toggleError,
  currency,
}: {
  rows: Row[];
  currency: string | null;
  onConfigure: (installation: string) => void;
  onToggle: (installation: string, enabled: boolean) => void;
  togglePending?: string;
  toggleError?: string;
}) {
  const t = useTranslations("payments.methods");

  if (!rows.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
        <IconCreditCard className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{t("emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {rows.map(({ provider, installation }) => {
          const ready =
            installation.configured && (provider.kind === "MANUAL" || installation.lastTestOk === true);
          const detail =
            installation.label ||
            installation.values.find((value) => value.key === "walletName")?.value ||
            provider.tagline;

          return (
            <li key={installation._id} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/30">
              <ProviderMark color={provider.brandColor} mark={provider.brandMark} logo={provider.logo} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{provider.name}</p>
                  <InstallationStatus installation={installation} kind={provider.kind} />
                  {currency && provider.currencies && !provider.currencies.includes(currency) && (
                    <Badge variant="warning" title={t("currencyUnsupported", { name: provider.name, currency })}>
                      {t("hiddenForCurrency", { currency })}
                    </Badge>
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">{detail}</p>
              </div>

              <Button
                size="sm"
                variant="ghost"
                className="bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary dark:bg-primary/15 dark:hover:bg-primary/25"
                onClick={() => onConfigure(installation._id)}
              >
                <IconAdjustments data-icon="inline-start" />
                {t("configure")}
              </Button>

              <Switch
                checked={installation.enabled}
                disabled={!ready || togglePending === installation._id}
                onCheckedChange={(enabled) => onToggle(installation._id, enabled)}
                aria-label={t("toggleLabel", { name: provider.name })}
                title={ready ? undefined : t(provider.kind === "GATEWAY" ? "toggleNeedsTest" : "toggleNeedsSetup")}
              />
            </li>
          );
        })}
      </ul>
      {toggleError && <p className="text-sm text-destructive">{toggleError}</p>}
    </div>
  );
}
