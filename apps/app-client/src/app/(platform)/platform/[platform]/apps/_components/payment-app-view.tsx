"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconCircleCheck, IconCircleX, IconLock, IconPlugConnected, IconPlus, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { platformHref } from "@/lib/utils/platform-path";
import type { PaymentInstallation, PaymentProvider } from "@/lib/types/commerce";

import { ConfigField, LinkRow } from "../../payments/_components/methods/configure-sheet";
import { InstallationStatus } from "../../payments/_components/methods/installation-status";
import { usePaymentActions, usePaymentCatalog } from "../../payments/_hooks/use-payment-methods";
import { AppDetails, AppPageShell, AppPageSkeleton, AppPanel, BackToMarket } from "./app-page-shell";

export function PaymentAppView({ installationId }: { installationId: string }) {
  const t = useTranslations("payments.methods");
  const tApps = useTranslations("apps");
  const { can, platform } = usePlatform();
  const allowed = can("PLATFORM_PAYMENTS_WRITE");
  const catalog = usePaymentCatalog({ enabled: allowed });

  if (!allowed) {
    return (
      <div className="space-y-6">
        <BackToMarket />
        <Alert>
          <IconLock />
          <AlertTitle>{t("noAccessTitle")}</AlertTitle>
          <AlertDescription>{t("noAccessHint")}</AlertDescription>
        </Alert>
      </div>
    );
  }
  if (catalog.isPending) return <AppPageSkeleton />;

  const provider = catalog.data?.providers.find((row) => row.installations.some((installation) => installation._id === installationId));
  const installation = provider?.installations.find((row) => row._id === installationId);
  if (!catalog.data || !provider || !installation) {
    return (
      <div className="space-y-6">
        <BackToMarket />
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconAlertTriangle className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{tApps("page.missingTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{tApps("page.missingHint")}</p>
          </div>
        </div>
      </div>
    );
  }

  const currency = platform.settings?.currency?.currencyCode?.toUpperCase() ?? null;
  return <PaymentApp key={installation._id} provider={provider} installation={installation} secretsReady={catalog.data.secretsReady} currency={currency} />;
}

function PaymentApp({
  provider,
  installation,
  secretsReady,
  currency,
}: {
  provider: PaymentProvider;
  installation: PaymentInstallation;
  secretsReady: boolean;
  currency: string | null;
}) {
  const t = useTranslations("payments.methods");
  const tApps = useTranslations("apps");
  const date = useDateFormat();
  const router = useRouter();
  const { subdomain } = usePlatform();
  const actions = usePaymentActions();
  const gateway = provider.kind === "GATEWAY";

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(installation.values.map(({ key, value }) => [key, value])),
  );
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [label, setLabel] = useState(installation.label ?? "");
  const [saved, setSaved] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const hints = Object.fromEntries(installation.secrets.map(({ key, hint }) => [key, hint]));
  const needsVault = !secretsReady && provider.fields.some((field) => field.type === "secret");
  const ready = installation.configured && (!gateway || installation.lastTestOk === true);
  const unsupported = Boolean(currency && provider.currencies && !provider.currencies.includes(currency));
  const appHref = (id: string) => platformHref(subdomain, `/apps/payments/${id}`);

  const save = () => {
    setSaved(false);
    actions.configure.mutate(
      {
        installation: installation._id,
        label: provider.singleton ? undefined : label.trim() || null,
        values: provider.fields.map((field) => ({
          key: field.key,
          value: field.type === "secret" ? (secrets[field.key] ?? "") : (values[field.key] ?? ""),
        })),
      },
      {
        onSuccess: () => {
          setSecrets({});
          setSaved(true);
        },
      },
    );
  };

  const addAnother = () =>
    actions.install.mutate(provider.key, {
      onSuccess: (created: PaymentInstallation) => router.push(appHref(created._id)),
    });

  return (
    <AppPageShell
      logo={{ kind: "image", src: provider.logo, color: provider.brandColor, mark: provider.brandMark }}
      name={installation.label && !provider.singleton ? `${provider.name} · ${installation.label}` : provider.name}
      kicker={tApps(gateway ? "market.kicker.gateway" : "market.kicker.manual")}
      badge={<InstallationStatus installation={installation} kind={provider.kind} />}
      description={provider.description}
      notice={
        <>
          {needsVault && (
            <Alert variant="warning">
              <IconAlertTriangle />
              <AlertTitle>{t("vaultTitle")}</AlertTitle>
              <AlertDescription>{t("vaultHint")}</AlertDescription>
            </Alert>
          )}
          {unsupported && (
            <Alert variant="warning">
              <IconAlertTriangle />
              <AlertDescription>{t("currencyUnsupported", { name: provider.name, currency: currency ?? "" })}</AlertDescription>
            </Alert>
          )}
        </>
      }
      aside={
        <>
          <AppPanel title={tApps("page.visibility")}>
            <label className={cn("flex items-center justify-between gap-3", !ready && "opacity-70")}>
              <span className="space-y-0.5">
                <span className="block text-sm font-medium">{t("toggleLabel", { name: provider.name })}</span>
                <span className="block text-xs text-muted-foreground">
                  {ready ? tApps(installation.enabled ? "page.visibleOn" : "page.visibleOff") : t(gateway ? "toggleNeedsTest" : "toggleNeedsSetup")}
                </span>
              </span>
              <Switch
                checked={installation.enabled}
                disabled={!ready || actions.setEnabled.isPending}
                onCheckedChange={(enabled) => actions.setEnabled.mutate({ installation: installation._id, enabled })}
              />
            </label>
            {actions.setEnabled.error && <p className="text-sm text-destructive">{actions.setEnabled.error.message}</p>}
            <Button variant="outline" className="w-full" nativeButton={false} render={<Link href={platformHref(subdomain, "/payments/methods")} />}>
              {tApps("page.allMethods")}
            </Button>
          </AppPanel>

          {!provider.singleton && (
            <AppPanel title={tApps("page.accounts")} hint={tApps("page.accountsHint")}>
              <ul className="-my-1 space-y-1">
                {provider.installations.map((row, index) => (
                  <li key={row._id}>
                    <Link
                      href={appHref(row._id)}
                      aria-current={row._id === installation._id ? "page" : undefined}
                      className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-muted aria-[current=page]:bg-primary/5 aria-[current=page]:font-medium aria-[current=page]:text-primary"
                    >
                      <span className="truncate">{row.label || tApps("page.accountN", { n: index + 1 })}</span>
                      <InstallationStatus installation={row} kind={provider.kind} />
                    </Link>
                  </li>
                ))}
              </ul>
              <Button variant="ghost" size="sm" className="w-full" disabled={actions.install.isPending} onClick={addAnother}>
                {actions.install.isPending ? <Spinner data-icon="inline-start" /> : <IconPlus data-icon="inline-start" />}
                {tApps("market.addAnother")}
              </Button>
              {actions.install.error && <p className="text-sm text-destructive">{actions.install.error.message}</p>}
            </AppPanel>
          )}

          <AppDetails
            rows={[
              { label: tApps("page.price"), value: tApps("market.free") },
              { label: tApps("page.category"), value: tApps("category.payments.title") },
              { label: tApps("page.type"), value: t(gateway ? "kindGateway" : "kindManual") },
              ...(provider.markets.length ? [{ label: tApps("page.markets"), value: provider.markets.join(" · ") }] : []),
              {
                label: tApps("page.currencies"),
                value: provider.currencies ? <span dir="ltr">{provider.currencies.join(" · ")}</span> : tApps("page.anyCurrency"),
              },
            ]}
          />

          <AppPanel>
            {confirmRemove ? (
              <div className="space-y-3">
                <p className="text-sm">{tApps("page.removeHint")}</p>
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={actions.uninstall.isPending}
                    onClick={() => actions.uninstall.mutate(installation._id, { onSuccess: () => router.push(platformHref(subdomain, "/apps")) })}
                  >
                    {actions.uninstall.isPending ? <Spinner data-icon="inline-start" /> : <IconTrash data-icon="inline-start" />}
                    {t("removeConfirm")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
                    {t("cancel")}
                  </Button>
                </div>
                {actions.uninstall.error && <p className="text-sm text-destructive">{actions.uninstall.error.message}</p>}
              </div>
            ) : (
              <Button variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={() => setConfirmRemove(true)}>
                <IconTrash data-icon="inline-start" />
                {tApps("page.remove")}
              </Button>
            )}
          </AppPanel>
        </>
      }
    >
      {gateway && provider.setupSteps.length > 0 && (
        <AppPanel title={t("setupTitle")}>
          <ol className="space-y-3">
            {provider.setupSteps.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm">
                <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-primary">{index + 1}</span>
                <span className="text-muted-foreground">{step}</span>
              </li>
            ))}
          </ol>
          {(installation.webhookUrl || installation.returnUrl) && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {installation.webhookUrl && <LinkRow label={t("webhookUrl")} value={installation.webhookUrl} />}
              {installation.returnUrl && <LinkRow label={t("returnUrl")} value={installation.returnUrl} />}
            </div>
          )}
        </AppPanel>
      )}

      <AppPanel title={tApps("page.settings")} hint={gateway ? t("saveResetsTest") : undefined}>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {!provider.singleton && (
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="installation-label">{t("labelField")}</FieldLabel>
                <Input id="installation-label" value={label} maxLength={60} placeholder={t("labelPlaceholder")} onChange={(event) => setLabel(event.target.value)} />
                <FieldDescription>{t("labelHint")}</FieldDescription>
              </Field>
            )}
            {provider.fields.map((field) => (
              <div key={field.key} className={field.type === "textarea" ? "md:col-span-2" : undefined}>
                <ConfigField
                  field={field}
                  value={field.type === "secret" ? (secrets[field.key] ?? "") : (values[field.key] ?? "")}
                  hint={hints[field.key]}
                  onChange={(value) =>
                    field.type === "secret"
                      ? setSecrets((current) => ({ ...current, [field.key]: value }))
                      : setValues((current) => ({ ...current, [field.key]: value }))
                  }
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
            {actions.configure.error && <p className="me-auto text-sm text-destructive">{actions.configure.error.message}</p>}
            {saved && !actions.configure.isPending && (
              <p className="me-auto flex items-center gap-1.5 text-sm text-success">
                <IconCircleCheck className="size-4" aria-hidden="true" />
                {t("saved")}
              </p>
            )}
            <Button type="submit" disabled={actions.configure.isPending || needsVault}>
              {actions.configure.isPending && <Spinner data-icon="inline-start" />}
              {t("save")}
            </Button>
          </div>
        </form>
      </AppPanel>

      {gateway && (
        <AppPanel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-semibold">{t("testTitle")}</h2>
              <p className="text-xs text-muted-foreground">
                {installation.lastTestedAt ? t("lastTested", { date: date.long(installation.lastTestedAt) }) : t("neverTested")}
              </p>
            </div>
            <Button variant="outline" disabled={!installation.configured || actions.test.isPending} onClick={() => actions.test.mutate(installation._id)}>
              {actions.test.isPending ? <Spinner data-icon="inline-start" /> : <IconPlugConnected data-icon="inline-start" />}
              {t("testAction")}
            </Button>
          </div>
          {installation.lastTestOk === true && (
            <Alert variant="success">
              <IconCircleCheck />
              <AlertTitle>{t("testOk")}</AlertTitle>
              <AlertDescription className="text-success/80">{t("testOkHint")}</AlertDescription>
            </Alert>
          )}
          {installation.lastTestOk === false && (
            <Alert variant="destructive">
              <IconCircleX />
              <AlertTitle>{t("testFailed")}</AlertTitle>
              <AlertDescription className="text-destructive/80" dir="auto">
                {installation.lastTestError}
              </AlertDescription>
            </Alert>
          )}
          {installation.lastWebhookAt && <p className="text-xs text-muted-foreground">{t("lastWebhook", { date: date.long(installation.lastWebhookAt) })}</p>}
        </AppPanel>
      )}
    </AppPageShell>
  );
}

