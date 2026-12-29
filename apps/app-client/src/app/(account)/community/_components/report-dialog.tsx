"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCircleCheckFilled } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { COMMUNITY_LIMITS, COMMUNITY_REPORT_REASONS, type CommunityReportReason, type CommunityTargetType, useReportCommunityContent } from "../_hooks/use-community";

export function ReportDialog({ target, onClose }: { target: { type: CommunityTargetType; id: string } | null; onClose: () => void }) {
  const t = useTranslations("community.report");
  const report = useReportCommunityContent();
  const [reason, setReason] = useState<CommunityReportReason | null>(null);
  const [note, setNote] = useState("");

  const close = () => {
    setReason(null);
    setNote("");
    report.reset();
    onClose();
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-md">
        {report.isSuccess ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <IconCircleCheckFilled className="size-10 text-success" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">{t("doneTitle")}</p>
              <p className="max-w-xs text-sm text-muted-foreground">{t("doneHint")}</p>
            </div>
            <Button variant="outline" onClick={close}>
              {t("close")}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("subtitle")}</DialogDescription>
            </DialogHeader>
            <div role="radiogroup" aria-label={t("reason")} className="grid gap-2">
              {COMMUNITY_REPORT_REASONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={reason === value}
                  onClick={() => setReason(value)}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    reason === value ? "border-primary bg-primary/[0.06] font-medium text-foreground" : "hover:bg-muted",
                  )}
                >
                  {t(`reasons.${value}`)}
                </button>
              ))}
            </div>
            <Textarea
              value={note}
              maxLength={COMMUNITY_LIMITS.reportNote}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("notePlaceholder")}
              className="min-h-20"
            />
            {report.error && <p className="text-sm text-destructive">{report.error.message}</p>}
            <DialogFooter>
              <Button variant="ghost" onClick={close}>
                {t("cancel")}
              </Button>
              <Button
                disabled={!reason || report.isPending}
                onClick={() => target && reason && report.mutate({ ...target, reason, note: note.trim() || undefined })}
              >
                {t("submit")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
