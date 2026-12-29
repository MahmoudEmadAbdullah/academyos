"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconExternalLink } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { type ThemeVersion, useThemeActions, versionLabel } from "../_hooks/use-themes";

export function PreviewVersionDialog({ version, onClose }: { version: ThemeVersion | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(version)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">{version && <Body key={version._id} version={version} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ version, onClose }: { version: ThemeVersion; onClose: () => void }) {
  const t = useTranslations("themes.preview");
  const common = useTranslations("common");
  const { previewVersion } = useThemeActions();
  const { mutate, data, error, isPending } = previewVersion;

  const requested = useRef(false);
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    mutate(version._id);
  }, [mutate, version._id]);

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("title", { version: versionLabel(version) })}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-3 text-sm">
        {isPending && (
          <p className="flex items-center gap-2 text-muted-foreground" role="status">
            <Spinner />
            {t("preparing")}
          </p>
        )}
        {data && (
          <p className="rounded-2xl bg-success/10 p-3 text-success">
            {t("ready")} <LtrText className="font-medium">{data.platform}</LtrText>
          </p>
        )}
        {error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}
        <p className="text-xs text-muted-foreground">{t("layoutNote", { layout: `${version.layoutKey}@${version.layoutVersion}` })}</p>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {common("close")}
        </Button>
        {data && (
          <Button nativeButton={false} render={<a href={data.url} target="_blank" rel="noopener noreferrer" />}>
            <IconExternalLink data-icon="inline-start" />
            {t("open")}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
