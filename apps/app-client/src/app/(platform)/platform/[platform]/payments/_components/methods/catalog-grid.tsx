"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconBolt, IconCheck, IconHandClick, IconPlus } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import type { PaymentProvider, PaymentProviderKey } from "@/lib/types/commerce";

import { ProviderMark } from "../provider-mark";

export function CatalogGrid({
  providers,
  onInstall,
  pendingKey,
  error,
  currency,
  manageHref,
}: {
  providers: PaymentProvider[];
  currency: string | null;
  onInstall: (provider: PaymentProvider) => void;
  pendingKey?: PaymentProviderKey;
  error?: string;
  manageHref: string;
}) {
  const t = useTranslations("payments.methods");

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {providers.map((provider) => {
          const installed = provider.installations.length > 0;
          const locked = provider.singleton && installed;
          const gateway = provider.kind === "GATEWAY";
          const unsupported = Boolean(currency && provider.currencies && !provider.currencies.includes(currency));

          return (
            <article
              key={provider.key}
              className="group relative flex flex-col gap-4 overflow-hidden rounded-xl border bg-card p-4 transition-colors hover:border-primary/30"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute -end-10 -top-10 size-32 rounded-full opacity-[0.07] blur-2xl transition-opacity group-hover:opacity-[0.12]"
                style={{ backgroundColor: provider.brandColor }}
              />

              <div className="flex items-start gap-3">
                <ProviderMark color={provider.brandColor} mark={provider.brandMark} logo={provider.logo} size="lg" />
                <div className="min-w-0 space-y-1.5">
                  <p className="font-semibold leading-none">{provider.name}</p>
                  <div className="flex flex-wrap gap-1">
                    <Badge variant={gateway ? "default" : "muted"}>
                      {gateway ? <IconBolt /> : <IconHandClick />}
                      {t(gateway ? "kindGateway" : "kindManual")}
                    </Badge>
                    {installed && (
                      <Badge variant="success">
                        <IconCheck />
                        {t("installed")}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">{provider.description}</p>

              {unsupported && (
                <p className="flex items-start gap-1.5 rounded-lg bg-warning/10 px-2.5 py-2 text-xs text-foreground">
                  <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
                  {t("currencyUnsupported", { name: provider.name, currency: currency ?? "" })}
                </p>
              )}

              <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap gap-1">
                  {provider.markets.map((market) => (
                    <Badge key={market} variant="outline" size="sm">
                      {market}
                    </Badge>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {installed && (
                    <Button size="sm" variant="outline" nativeButton={false} render={<Link href={manageHref} />}>
                      {t("manage")}
                    </Button>
                  )}
                  {!locked && (
                    <Button size="sm" variant={installed ? "outline" : "default"} disabled={Boolean(pendingKey)} onClick={() => onInstall(provider)}>
                      {pendingKey === provider.key ? <Spinner data-icon="inline-start" /> : <IconPlus data-icon="inline-start" />}
                      {t(installed ? "installAnother" : "install")}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
