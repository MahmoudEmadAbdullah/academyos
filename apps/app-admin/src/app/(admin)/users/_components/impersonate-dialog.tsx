"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconExternalLink, IconShieldLock } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { type UserPlatform, useStartImpersonation } from "../_hooks/use-users";

const REASON_MIN = 5;

export function ImpersonateDialog({ platform, onClose }: { platform: UserPlatform | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(platform)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">{platform && <Body key={platform._id} platform={platform} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ platform, onClose }: { platform: UserPlatform; onClose: () => void }) {
  const t = useTranslations("users.impersonate");
  const common = useTranslations("common");
  const start = useStartImpersonation();
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= REASON_MIN;
  const url = start.data?.url;

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="flex items-center gap-2.5 text-lg font-semibold">
          <IconShieldLock className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {t("title")}
        </DialogTitle>
        <DialogDescription>{platform.name}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <ul className="list-disc space-y-1.5 rounded-2xl border bg-muted/40 py-3 ps-8 pe-4 text-sm text-muted-foreground">
          <li>{t("rule.owner")}</li>
          <li>{t("rule.time")}</li>
          <li>{t("rule.blocked")}</li>
          <li>{t("rule.logged")}</li>
        </ul>

        {url ? (
          <p className="rounded-2xl bg-success/10 p-3 text-sm text-success">{t("ready")}</p>
        ) : (
          <Field>
            <FieldLabel htmlFor="impersonate-reason">{t("reason")}</FieldLabel>
            <Textarea
              id="impersonate-reason"
              rows={3}
              autoFocus
              value={reason}
              maxLength={300}
              placeholder={t("reasonPlaceholder")}
              onChange={(event) => setReason(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">{t("reasonHint")}</p>
          </Field>
        )}

        {start.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{start.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={start.isPending}>
          {common(url ? "close" : "cancel")}
        </Button>
        {url ? (
          <Button nativeButton={false} render={<a href={url} target="_blank" rel="noopener noreferrer" />} onClick={onClose}>
            <IconExternalLink data-icon="inline-start" />
            {t("open")}
          </Button>
        ) : (
          <Button disabled={!valid || start.isPending} onClick={() => start.mutate({ platform: platform._id, reason: reason.trim() })}>
            {start.isPending && <Spinner />}
            {t("submit")}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
