"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconLock, IconPlus } from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePaymentActions, usePaymentCatalog } from "../../_hooks/use-payment-methods";
import { ConfigureSheet } from "./configure-sheet";
import { InstalledMethods } from "./installed-methods";

export function PaymentMethodsView() {
  const t = useTranslations("payments.methods");
  const { subdomain, can, platform } = usePlatform();
  const editable = can("PLATFORM_PAYMENTS_WRITE");
  const catalog = usePaymentCatalog();
  const actions = usePaymentActions();
  const [open, setOpen] = useState<string | null>(null);

  if (!editable) {
    return (
      <Alert>
        <IconLock />
        <AlertTitle>{t("noAccessTitle")}</AlertTitle>
        <AlertDescription>{t("noAccessHint")}</AlertDescription>
      </Alert>
    );
  }

  if (catalog.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-44 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (catalog.error || !catalog.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => catalog.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const { providers, secretsReady } = catalog.data;
  const installed = providers.flatMap((provider) =>
    provider.installations.map((installation) => ({ provider, installation })),
  );
  const selected = installed.find((row) => row.installation._id === open) ?? null;
  const currencyMissing = !platform.settings?.currency;
  const currency = platform.settings?.currency?.currencyCode?.toUpperCase() ?? null;

  return (
    <div className="space-y-6">
      {currencyMissing && (
        <Alert variant="warning">
          <IconAlertTriangle />
          <AlertTitle>{t("currencyMissingTitle")}</AlertTitle>
          <AlertDescription>
            {t("currencyMissingHint")}{" "}
            <Link className="font-medium underline underline-offset-4" href={platformHref(subdomain, "/settings/general")}>
              {t("currencyMissingAction")}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionTitle title={t("installedTitle")} hint={t("installedHint")} />
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href={platformHref(subdomain, "/apps")} />}>
            <IconPlus data-icon="inline-start" />
            {t("catalogTitle")}
          </Button>
        </div>
        <InstalledMethods
          rows={installed}
          onConfigure={setOpen}
          onToggle={(installation, enabled) => actions.setEnabled.mutate({ installation, enabled })}
          togglePending={actions.setEnabled.isPending ? actions.setEnabled.variables?.installation : undefined}
          toggleError={actions.setEnabled.error?.message}
          currency={currency}
        />
      </section>

      <ConfigureSheet
        key={selected?.installation._id ?? "none"}
        row={selected}
        secretsReady={secretsReady}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}

function SectionTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="space-y-0.5">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
