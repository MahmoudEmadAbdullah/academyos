"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import {
  IconAlertTriangle,
  IconBrandWhatsapp,
  IconCheck,
  IconExternalLink,
  IconInfoCircle,
  IconRefresh,
  IconUnlink,
} from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { AppDetails, AppPageShell, AppPanel } from "./app-page-shell";
import { usePlatformWhatsapp, useWhatsappActions, type WhatsappConnection, type WhatsappTemplateStatus } from "../_hooks/use-whatsapp";
import { loadFacebookSdk, runWhatsappSignup, WhatsappSignupCancelled, type WhatsappSignupConfig } from "../_hooks/whatsapp-signup";

const WHATSAPP_MANAGER_URL = "https://business.facebook.com/wa/manage/home/";

export function WhatsappView() {
  const t = useTranslations("apps");
  const state = usePlatformWhatsapp();
  const connection = state.data?.connection ?? null;
  const broken = connection?.status === "BROKEN";

  return (
    <AppPageShell
      logo={{ kind: "brand", brand: "whatsapp" }}
      name={t("whatsapp.name")}
      kicker={t("market.kicker.whatsapp")}
      description={t("whatsapp.subtitle")}
      badge={
        connection && (
          <Badge variant={broken ? "destructive" : "success"}>
            <BadgeDot />
            {t(broken ? "whatsapp.statusBroken" : "whatsapp.statusConnected")}
          </Badge>
        )
      }
      aside={
        <>
          {connection && (
            <AppPanel title={t("page.number")}>
              <div className="space-y-1">
                <p className="font-medium" dir="ltr">
                  {connection.phone}
                </p>
                {connection.verifiedName && <p className="truncate text-sm text-muted-foreground">{connection.verifiedName}</p>}
              </div>
            </AppPanel>
          )}
          <AppDetails
            rows={[
              { label: t("page.price"), value: t("page.whatsappPrice") },
              { label: t("page.category"), value: t("category.messaging.title") },
            ]}
          />
          <AppPanel title={t("page.whatsappSends")}>
            <ul className="space-y-1.5 text-sm">
              {(["results", "monthly"] as const).map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <IconCheck className="mt-0.5 size-4 shrink-0 text-icon" aria-hidden="true" />
                  {t(`page.whatsappSend.${key}`)}
                </li>
              ))}
            </ul>
          </AppPanel>
        </>
      }
    >
      <WhatsappContent />
    </AppPageShell>
  );
}

const TEMPLATE_TONE: Record<WhatsappTemplateStatus, "success" | "warning" | "destructive"> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "destructive",
};

function WhatsappContent() {
  const t = useTranslations("apps.whatsapp");
  const { can } = usePlatform();
  const state = usePlatformWhatsapp();
  const editable = can("PLATFORM_WHATSAPP_WRITE");

  if (state.isPending) return <Skeleton className="h-64 rounded-xl" />;

  if (state.error || !state.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => state.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const { connection, signup } = state.data;
  if (connection) return <ConnectedCard connection={connection} editable={editable} />;

  if (!signup) {
    return (
      <Alert>
        <IconInfoCircle />
        <AlertTitle>{t("unavailableTitle")}</AlertTitle>
        <AlertDescription>{t("unavailableHint")}</AlertDescription>
      </Alert>
    );
  }

  return <ConnectCard config={signup} editable={editable} />;
}

function ConnectCard({ config, editable }: { config: WhatsappSignupConfig; editable: boolean }) {
  const t = useTranslations("apps.whatsapp");
  const actions = useWhatsappActions();
  const [coexistence, setCoexistence] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadFacebookSdk(config).catch(() => setError(t("sdkError")));
  }, [config, t]);

  const connect = async () => {
    setError(null);
    setBusy(true);
    try {
      const sdk = await loadFacebookSdk(config);
      const result = await runWhatsappSignup(sdk, config, coexistence);
      await actions.connect.mutateAsync(result);
    } catch (caught) {
      if (!(caught instanceof WhatsappSignupCancelled)) {
        const message = (caught as Error).message;
        setError(message === "signup" || message === "session" || message === "sdk" ? t("signupError") : message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 rounded-xl border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t("chooseTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("chooseHint")}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("chooseTitle")}>
        {([true, false] as const).map((value) => {
          const name = value ? "existing" : "fresh";
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={coexistence === value}
              onClick={() => setCoexistence(value)}
              className={cn(
                "space-y-1 rounded-lg border p-3.5 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                coexistence === value ? "border-primary bg-primary/5" : "hover:border-primary/30",
              )}
            >
              <p className="text-sm font-medium">{t(`number.${name}.title`)}</p>
              <p className="text-sm text-muted-foreground">{t(`number.${name}.hint`)}</p>
            </button>
          );
        })}
      </div>

      <Alert variant="warning">
        <IconAlertTriangle />
        <AlertTitle>{t(coexistence ? "number.existing.warningTitle" : "number.fresh.warningTitle")}</AlertTitle>
        <AlertDescription>{t(coexistence ? "number.existing.warning" : "number.fresh.warning")}</AlertDescription>
      </Alert>

      <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">
        <li>{t("need.facebook")}</li>
        <li>{t("need.card")}</li>
      </ul>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {editable ? (
        <Button disabled={busy} onClick={connect}>
          {busy ? <Spinner data-icon="inline-start" /> : <IconBrandWhatsapp data-icon="inline-start" />}
          {t("connect")}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{t("needsWrite")}</p>
      )}
    </div>
  );
}

function ConnectedCard({ connection, editable }: { connection: WhatsappConnection; editable: boolean }) {
  const t = useTranslations("apps.whatsapp");
  const actions = useWhatsappActions();
  const [confirming, setConfirming] = useState(false);
  const broken = connection.status === "BROKEN";

  const disconnect = () => actions.disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) });

  return (
    <div className="space-y-5">
      {broken && (
        <Alert variant="destructive">
          <IconAlertTriangle />
          <AlertTitle>{t("brokenTitle")}</AlertTitle>
          <AlertDescription>{t("brokenHint")}</AlertDescription>
        </Alert>
      )}

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <IconBrandWhatsapp className="size-10 shrink-0 text-[#25D366]" stroke={1.5} aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold" dir="ltr">
                {connection.phone}
              </p>
              {connection.verifiedName && <p className="truncate text-sm text-muted-foreground">{connection.verifiedName}</p>}
            </div>
          </div>
          <Badge variant={broken ? "destructive" : "success"}>
            <BadgeDot />
            {t(broken ? "statusBroken" : "statusConnected")}
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground">{t(connection.coexistence ? "modeExisting" : "modeFresh")}</p>

        <a
          href={WHATSAPP_MANAGER_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          {t("paymentLink")}
          <IconExternalLink className="size-4" aria-hidden="true" />
        </a>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold">{t("templatesTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("templatesHint")}</p>
        </div>
        <ul className="divide-y">
          {connection.templates.map((template) => (
            <li key={`${template.kind}:${template.language}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-sm">
                {t(`template.${template.kind}`)}
                <span className="text-muted-foreground"> ({t(`language.${template.language}`)})</span>
              </span>
              <Badge variant={TEMPLATE_TONE[template.status]}>
                {template.status === "APPROVED" && <IconCheck />}
                {t(`templateStatus.${template.status}`)}
              </Badge>
            </li>
          ))}
        </ul>
      </section>

      {editable && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={actions.refresh.isPending} onClick={() => actions.refresh.mutate()}>
            {actions.refresh.isPending ? <Spinner data-icon="inline-start" /> : <IconRefresh data-icon="inline-start" />}
            {t("refresh")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
            <IconUnlink data-icon="inline-start" />
            {t("disconnect")}
          </Button>
        </div>
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("disconnectTitle")}</DialogTitle>
            <DialogDescription>{t("disconnectHint")}</DialogDescription>
          </DialogHeader>
          {actions.disconnect.error && <p className="text-sm text-destructive">{actions.disconnect.error.message}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" disabled={actions.disconnect.isPending} onClick={disconnect}>
              {actions.disconnect.isPending && <Spinner data-icon="inline-start" />}
              {t("disconnect")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
