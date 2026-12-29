"use client";

import { useTranslations } from "next-intl";

import { Switch } from "@academyos/frontend-shared/components/ui/switch";

export type TeamCounts = { internalPlatforms: number; internalUsers: number };

export function TeamToggle({ checked, onChange, team }: { checked: boolean; onChange: (checked: boolean) => void; team?: TeamCounts | null }) {
  const t = useTranslations("common");
  if (!team || team.internalPlatforms + team.internalUsers === 0) return null;

  return (
    <label className="flex h-9 items-center gap-2 text-sm text-muted-foreground">
      <Switch checked={checked} onCheckedChange={(value) => onChange(Boolean(value))} />
      {t("includeTeam")}
    </label>
  );
}
