"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconRefresh } from "@easy-edu/icons";
import { cn } from "cn";

import { DateRangeFilter, lastDays } from "@/components/custom/date-range-filter";
import { TeamToggle } from "@/components/custom/team-toggle";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { ATTRIBUTION_MODELS, type AttributionModel, type CampaignStatus, CURRENCY, type Dimension, type LinkStatus, type ReportSettings } from "../_hooks/use-marketing";

const WINDOWS = [7, 30, 90] as const;

export function useReportSettings(days = 30) {
  const [settings, setSettings] = useState<ReportSettings>(() => ({ range: lastDays(days), windowDays: 30, model: "last", includeInternal: false }));
  return [settings, setSettings] as const;
}

export function ReportControls({
  settings,
  onChange,
  internalUsers,
  fetching,
  onRefresh,
  showModel = true,
}: {
  settings: ReportSettings;
  onChange: (settings: ReportSettings) => void;
  internalUsers?: number;
  fetching?: boolean;
  onRefresh?: () => void;
  showModel?: boolean;
}) {
  const t = useTranslations("marketing");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DateRangeFilter value={settings.range} onChange={(range) => onChange({ ...settings, range })} clearable={false} />
      <NativeSelect
        aria-label={t("window.label")}
        className="h-9 w-auto"
        value={settings.windowDays}
        onChange={(event) => onChange({ ...settings, windowDays: Number(event.target.value) })}
      >
        {WINDOWS.map((days) => (
          <option key={days} value={days}>
            {t("window.option", { days })}
          </option>
        ))}
      </NativeSelect>
      {showModel && (
        <NativeSelect
          aria-label={t("model.label")}
          className="h-9 w-auto"
          value={settings.model}
          onChange={(event) => onChange({ ...settings, model: event.target.value as AttributionModel })}
        >
          {ATTRIBUTION_MODELS.map((model) => (
            <option key={model} value={model}>
              {t(`model.${model}`)}
            </option>
          ))}
        </NativeSelect>
      )}
      <TeamToggle checked={settings.includeInternal} onChange={(includeInternal) => onChange({ ...settings, includeInternal })} team={internalUsers != null ? { internalPlatforms: 0, internalUsers } : null} />
      {onRefresh && (
        <Button variant="outline" size="sm" className="h-9" disabled={fetching} onClick={onRefresh}>
          <IconRefresh data-icon="inline-start" className={cn(fetching && "animate-spin")} />
          {t("refresh")}
        </Button>
      )}
    </div>
  );
}

export function useMetricFormat() {
  const format = useFormatter();
  const money = useMoneyFormat();
  return {
    number: (value: number) => format.number(value),
    percent: (value: number | null) => (value == null ? "—" : format.number(value, { style: "percent", maximumFractionDigits: 1 })),
    money: (value: number | null) => (value == null ? "—" : money(Math.round(value), CURRENCY)),
    ratio: (value: number | null) => (value == null ? "—" : `${format.number(value, { maximumFractionDigits: 2 })}×`),
  };
}

export function useDimensionLabel() {
  const t = useTranslations("marketing");
  return (dimension: Dimension, key: string, label: string | null): string => {
    if (key === "none" || label == null) return t(`none.${dimension}`);
    switch (dimension) {
      case "heard_from":
        return t.has(`heardFrom.${key}`) ? t(`heardFrom.${key}`) : key;
      case "segment":
        return t.has(`segment.${key}`) ? t(`segment.${key}`) : key;
      case "students":
        return t.has(`students.${key}`) ? t(`students.${key}`) : key;
      case "client":
        return t.has(`client.${key}`) ? t(`client.${key}`) : key;
      case "source":
        return t.has(`source.${key}`) ? t(`source.${key}`) : key;
      case "medium":
        return t.has(`medium.${key}`) ? t(`medium.${key}`) : key;
      default:
        return label;
    }
  };
}

const CAMPAIGN_BADGE: Record<CampaignStatus, "success" | "warning" | "muted"> = { active: "success", ended: "warning", archived: "muted" };
const LINK_BADGE: Record<LinkStatus, "success" | "warning" | "muted"> = { active: "success", paused: "warning", archived: "muted" };

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const t = useTranslations("marketing");
  return (
    <Badge variant={CAMPAIGN_BADGE[status]}>
      <BadgeDot />
      {t(`campaignStatus.${status}`)}
    </Badge>
  );
}

export function LinkStatusBadge({ status }: { status: LinkStatus }) {
  const t = useTranslations("marketing");
  return (
    <Badge variant={LINK_BADGE[status]}>
      <BadgeDot />
      {t(`linkStatus.${status}`)}
    </Badge>
  );
}

export { FilterChips } from "../../affiliates/_components/shared";
