"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconCalendarPlus, IconCircleCheck, IconLock, IconPlugConnected, IconUnlink, IconUsers } from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { type MeetingProvider, openMeetingPopup, useMeetingAppActions, useMeetingApps } from "../_hooks/use-meeting-apps";
import { useMeetingReturn } from "../_hooks/use-meeting-return";
import { AppDetails, AppPageShell, AppPageSkeleton, AppPanel, BackToMarket } from "./app-page-shell";

const STEPS = [
  { key: "connect", icon: IconPlugConnected },
  { key: "schedule", icon: IconCalendarPlus },
  { key: "join", icon: IconUsers },
] as const;

export function MeetingAppView({ provider }: { provider: MeetingProvider }) {
  const t = useTranslations("apps.meetings");
  const tApps = useTranslations("apps");
  const { subdomain, can } = usePlatform();
  const readable = can("PLATFORM_SCHEDULE_READ");
  const editable = can("PLATFORM_SCHEDULE_WRITE");
  const apps = useMeetingApps({ enabled: readable });
  const actions = useMeetingAppActions();
  const returned = useMeetingReturn();
  const [confirming, setConfirming] = useState(false);
  const [adult, setAdult] = useState(false);

  if (!readable) {
    return (
      <div className="space-y-6">
        <BackToMarket />
        <Alert>
          <IconLock />
          <AlertTitle>{tApps("market.noAccessTitle")}</AlertTitle>
          <AlertDescription>{tApps("market.noAccessHint")}</AlertDescription>
        </Alert>
      </div>
    );
  }
  if (apps.isPending) return <AppPageSkeleton />;

  const app = apps.data?.find((row) => row.provider === provider);
  if (!app) return null;
  const connection = app.connection;
  const broken = connection?.status === "BROKEN";
  const name = t(`${provider}.name`);
  const company = provider === "ZOOM" ? "Zoom" : "Google";
  const connect = () => actions.connect.mutate({ provider, popup: openMeetingPopup() });

  return (
    <AppPageShell
      logo={{ kind: "brand", brand: provider === "ZOOM" ? "zoom" : "google-meet" }}
      name={name}
      kicker={tApps("market.kicker.meeting", { company })}
      description={t(`${provider}.description`)}
      badge={
        connection ? (
          <Badge variant={broken ? "destructive" : "success"}>
            <BadgeDot />
            {t(broken ? "statusBroken" : "statusConnected")}
          </Badge>
        ) : (
          !app.available && <Badge variant="muted">{t("unavailable")}</Badge>
        )
      }
      notice={
        returned?.provider === provider && (
          <Alert variant={returned.result === "connected" ? "default" : "destructive"}>
            {returned.result === "connected" ? <IconCircleCheck /> : <IconAlertTriangle />}
            <AlertTitle>{t(`result.${returned.result}.title`, { name })}</AlertTitle>
            <AlertDescription>{t(`result.${returned.result}.hint`)}</AlertDescription>
          </Alert>
        )
      }
      aside={
        <>
          <AppPanel title={t("account")}>
            {connection ? (
              <>
                <div className="space-y-1">
                  <p className="truncate font-medium" dir="ltr">
                    {connection.email ?? connection.displayName}
                  </p>
                  {connection.displayName && connection.email && <p className="truncate text-sm text-muted-foreground">{connection.displayName}</p>}
                </div>
                {broken ? (
                  <p className="text-sm text-destructive">{t("brokenHint")}</p>
                ) : connection.freeTier ? (
                  <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm">{t("freeTier", { minutes: app.freeLimitMin })}</p>
                ) : null}
                <div className="flex flex-col gap-2">
                  {editable && broken && (
                    <Button disabled={actions.connect.isPending} onClick={connect}>
                      {actions.connect.isPending && <Spinner data-icon="inline-start" />}
                      {t("reconnect")}
                    </Button>
                  )}
                  <Button variant="outline" nativeButton={false} render={<Link href={platformHref(subdomain, "/courses/schedule")} />}>
                    {t("openSchedule")}
                  </Button>
                  {editable && (
                    <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirming(true)}>
                      <IconUnlink data-icon="inline-start" />
                      {t("disconnect")}
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{app.available ? t("yourAccount", { minutes: app.freeLimitMin }) : t("unavailableHint")}</p>
                {editable && app.available && (
                  <label className="flex items-start gap-3 text-sm">
                    <Checkbox checked={adult} onCheckedChange={(value) => setAdult(Boolean(value))} className="mt-0.5" />
                    <span>{t("ageConfirm")}</span>
                  </label>
                )}
                {editable && app.available && (
                  <Button className="w-full" disabled={!adult || actions.connect.isPending} onClick={connect}>
                    {actions.connect.isPending && <Spinner data-icon="inline-start" />}
                    {t("connect")}
                  </Button>
                )}
              </>
            )}
            {actions.connect.error && <p className="text-sm text-destructive">{actions.connect.error.message}</p>}
            {!editable && <p className="text-sm text-muted-foreground">{t("needsWrite")}</p>}
          </AppPanel>

          <AppDetails
            rows={[
              { label: tApps("page.price"), value: tApps("market.free") },
              { label: tApps("page.category"), value: tApps("category.meetings.title") },
              { label: t("details.limit"), value: t("detailsLimit", { minutes: app.freeLimitMin }) },
            ]}
          />

          <AppPanel title={t("details.permissions")}>
            <ul className="space-y-1.5 text-sm">
              {(provider === "ZOOM" ? ["account", "meetings"] : ["account", "calendar"]).map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <IconCircleCheck className="mt-0.5 size-4 shrink-0 text-icon" aria-hidden="true" />
                  {t(`permission.${key}`)}
                </li>
              ))}
            </ul>
          </AppPanel>
        </>
      }
    >
      <section className="space-y-3">
        <h2 className="text-base font-semibold">{t("howTitle")}</h2>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {STEPS.map(({ key, icon: Icon }, index) => (
            <li key={key} className="space-y-2 rounded-2xl border bg-card p-5">
              <div className="flex items-center justify-between">
                <Icon className="size-6 text-icon" aria-hidden="true" />
                <span className="text-xs font-medium tabular-nums text-muted-foreground">{index + 1}</span>
              </div>
              <p className="text-sm font-medium">{t(`how.${key}.title`)}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{t(`how.${key}.hint`, { name })}</p>
            </li>
          ))}
        </ol>
      </section>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("disconnectTitle", { name })}</DialogTitle>
            <DialogDescription>{t("disconnectHint")}</DialogDescription>
          </DialogHeader>
          {actions.disconnect.error && <p className="text-sm text-destructive">{actions.disconnect.error.message}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" disabled={actions.disconnect.isPending} onClick={() => actions.disconnect.mutate(provider, { onSuccess: () => setConfirming(false) })}>
              {actions.disconnect.isPending && <Spinner data-icon="inline-start" />}
              {t("disconnect")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppPageShell>
  );
}
