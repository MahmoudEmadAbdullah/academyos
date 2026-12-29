"use client";

import { useTranslations } from "next-intl";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { CENTER_FEATURES_KEYS, useCenterFeatures, useSetCenterFeature } from "../_hooks/use-center-features";

export function CenterFeaturesCard() {
  const t = useTranslations("platformSettings.centerFeatures");
  const { can } = usePlatform();
  const features = useCenterFeatures();
  const save = useSetCenterFeature();
  const editable = can("PLATFORM_SETTINGS_WRITE");

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="space-y-1">
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </div>
      {features.isPending ? (
        <Skeleton className="h-24 rounded-xl" />
      ) : features.error ? (
        <p className="text-sm text-destructive">{features.error.message}</p>
      ) : (
        <div className="space-y-4">
          {CENTER_FEATURES_KEYS.map((key) => (
            <label key={key} className="flex items-start gap-3 text-sm">
              <Switch
                checked={!features.data?.has(key)}
                disabled={!editable || save.isPending}
                onCheckedChange={(enabled) => save.mutate({ feature: key, enabled })}
              />
              <span>
                <span className="font-medium">{t(`${key}.title`)}</span>
                <span className="block text-muted-foreground">{t(`${key}.hint`)}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      {save.error && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
    </section>
  );
}
