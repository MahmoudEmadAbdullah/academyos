"use client";

import { useSyncExternalStore } from "react";
import {
  IconBellRinging,
  IconBolt,
  IconCertificate,
  IconCoin,
  IconPlayerPlay,
  IconUsers,
  IconVolume,
  IconVolumeOff,
  type TablerIcon,
  IconSparkles,
  IconMessages,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useTranslations } from "next-intl";

import { SettingsHero } from "@/app/(platform)/platform/[platform]/settings/_components/settings-hero";
import { IconBadge } from "@/components/custom/icon-badge";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { type NotificationPreference, useNotificationPreferences, useSaveNotificationPreferences } from "@/hooks/platforms/use-notification-preferences";
import {
  isNotificationSoundMuted,
  previewNotificationSound,
  setNotificationSoundMuted,
  subscribeNotificationSound,
} from "@/lib/utils/notification-sound";

import { notificationIcon } from "./notification-icons";

const GROUPS: { key: NotificationPreference["group"]; icon: TablerIcon }[] = [
  { key: "sales", icon: IconCoin },
  { key: "billing", icon: IconBellRinging },
  { key: "learning", icon: IconCertificate },
  { key: "students", icon: IconUsers },
  { key: "assistant", icon: IconSparkles },
  { key: "community", icon: IconMessages },
];

export function NotificationPreferencesView() {
  const t = useTranslations("notificationPreferences");
  const preferences = useNotificationPreferences();
  const save = useSaveNotificationPreferences();
  const rows = preferences.data ?? [];

  const apply = (types: string[], enabled: boolean) => {
    const changed = new Set(types);
    save.mutate(rows.filter((row) => !row.locked && (changed.has(row.type) ? !enabled : !row.enabled)).map((row) => row.type));
  };

  const urgent = rows.filter((row) => row.locked);
  const enabled = rows.filter((row) => row.enabled).length;

  return (
    <>
      <SettingsHero
        title={t("title")}
        description={t("subtitle")}
        stats={
          preferences.data
            ? [
                { key: "on", icon: IconBellRinging, tone: "success", label: t("statOn"), value: `${enabled} / ${rows.length}` },
                { key: "urgent", icon: IconBolt, label: t("statUrgent"), value: urgent.length },
              ]
            : undefined
        }
      />

      {save.error && (
        <Alert variant="destructive">
          <AlertDescription>{save.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SoundCard />
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 md:p-6">
          <header className="flex items-start gap-3">
            <IconBadge icon={IconBolt} size="md" />
            <div className="min-w-0 space-y-1">
              <h2 className="text-base font-semibold">{t("urgentTitle")}</h2>
              <p className="text-sm text-muted-foreground">{t("urgentHint")}</p>
            </div>
          </header>
          {preferences.isPending ? (
            <Skeleton className="h-16 rounded-xl" />
          ) : (
            <ul className="mt-auto flex flex-wrap gap-2">
              {urgent.map((row) => {
                const Icon = notificationIcon(row.type);
                return (
                  <li key={row.type} className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2.5 py-1.5 text-xs font-medium">
                    <Icon className="size-4 text-icon" aria-hidden />
                    {row.name}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {preferences.isPending ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : preferences.isError ? (
        <Alert variant="destructive">
          <AlertDescription>{preferences.error.message}</AlertDescription>
        </Alert>
      ) : (
        <div className="gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
          {GROUPS.map((group) => {
            const items = rows.filter((row) => row.group === group.key);
            if (!items.length) return null;
            const optional = items.filter((row) => !row.locked);
            const on = items.filter((row) => row.enabled).length;
            const allOn = optional.every((row) => row.enabled);
            return (
              <section key={group.key} className="overflow-hidden rounded-2xl border bg-card">
                <header className="flex items-center gap-3 border-b bg-muted/30 px-5 py-4">
                  <IconBadge icon={group.icon} size="md" />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold">{t(`group.${group.key}`)}</h2>
                    <p className="text-xs text-muted-foreground">{t("groupCount", { on, total: items.length })}</p>
                  </div>
                  {optional.length > 0 && (
                    <Switch
                      checked={allOn}
                      onCheckedChange={(next) => apply(optional.map((row) => row.type), next)}
                      aria-label={t("groupToggle", { group: t(`group.${group.key}`) })}
                    />
                  )}
                </header>
                <ul className="divide-y">
                  {items.map((row) => (
                    <li key={row.type}>
                      <label className={cn("flex items-start gap-3 px-5 py-4", !row.locked && "cursor-pointer hover:bg-muted/30")}>
                        <IconBadge icon={notificationIcon(row.type)} size="sm" className="mt-0.5" />
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="block text-sm font-medium">{row.name}</span>
                          <span className="block text-xs leading-5 text-muted-foreground">{row.hint}</span>
                        </span>
                        {row.locked ? (
                          <Badge variant="muted" className="mt-0.5 shrink-0" title={t("lockedHint")}>
                            {t("locked")}
                          </Badge>
                        ) : (
                          <Switch className="mt-0.5" checked={row.enabled} onCheckedChange={(next) => apply([row.type], next)} aria-label={row.name} />
                        )}
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function SoundCard() {
  const t = useTranslations("notificationPreferences");
  const muted = useSyncExternalStore(subscribeNotificationSound, isNotificationSoundMuted, () => false);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 md:p-6">
      <header className="flex items-start gap-3">
        <IconBadge icon={muted ? IconVolumeOff : IconVolume} size="md" />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-base font-semibold">{t("soundTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("soundHint")}</p>
        </div>
        <Switch checked={!muted} onCheckedChange={(on) => setNotificationSoundMuted(!on)} aria-label={t("soundTitle")} />
      </header>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-3">
        <span className="text-sm text-muted-foreground">{muted ? t("soundOff") : t("soundOn")}</span>
        <Button variant="outline" size="sm" onClick={previewNotificationSound}>
          <IconPlayerPlay data-icon="inline-start" />
          {t("soundPreview")}
        </Button>
      </div>
    </section>
  );
}
