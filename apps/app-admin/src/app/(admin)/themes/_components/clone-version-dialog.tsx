"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { type ThemeVersion, useThemeActions, versionLabel } from "../_hooks/use-themes";

const BUMPS = ["patch", "minor", "major"] as const;
type Bump = (typeof BUMPS)[number];

function preview(semver: string | null, bump: Bump): string | null {
  const parts = semver?.split(".").map(Number);
  if (!parts || parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [major, minor, patch] = parts;
  return bump === "major" ? `${major + 1}.0.0` : bump === "minor" ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
}

export function CloneVersionDialog({
  themeId,
  latest,
  source,
  onClose,
}: {
  themeId: string;
  latest: ThemeVersion | null;
  source: ThemeVersion | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(source)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">{source && <Body key={source._id} themeId={themeId} latest={latest ?? source} source={source} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ themeId, latest, source, onClose }: { themeId: string; latest: ThemeVersion; source: ThemeVersion; onClose: () => void }) {
  const t = useTranslations("themes.clone");
  const common = useTranslations("common");
  const { cloneVersion } = useThemeActions();
  const [bump, setBump] = useState<Bump>("patch");

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("title")}</DialogTitle>
        <DialogDescription>{t("hint", { version: versionLabel(source) })}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid gap-2" role="radiogroup" aria-label={t("bump")}>
          {BUMPS.map((option) => {
            const next = preview(latest.semver, option);
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={bump === option}
                onClick={() => setBump(option)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border p-3 text-start outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  bump === option ? "border-primary bg-secondary/50" : "hover:bg-muted/50",
                )}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{t(`option.${option}`)}</span>
                  <span className="block text-xs text-muted-foreground">{t(`optionHint.${option}`)}</span>
                </span>
                {next && (
                  <span className={cn("shrink-0 text-sm font-semibold tabular-nums", bump === option ? "text-primary" : "text-muted-foreground")} dir="ltr">
                    {next}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {cloneVersion.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{cloneVersion.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={cloneVersion.isPending}>
          {common("cancel")}
        </Button>
        <Button disabled={cloneVersion.isPending} onClick={() => cloneVersion.mutate({ theme: themeId, cloneFrom: source._id, bump }, { onSuccess: onClose })}>
          {cloneVersion.isPending && <Spinner />}
          {t("submit")}
        </Button>
      </DialogFooter>
    </>
  );
}
