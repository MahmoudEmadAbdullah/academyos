"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { cn } from "cn";

const QUICK_REASONS = ["notReceived", "amountMismatch", "wrongReference", "duplicate"] as const;

export function RejectDialog({
  open,
  code,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  code?: string;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const t = useTranslations("payments.review");
  const [reason, setReason] = useState("");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setReason("");
          onClose();
        }
      }}
    >
      <DialogContent>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim()) onSubmit(reason.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("rejectTitle", { code: code ?? "" })}</DialogTitle>
            <DialogDescription>{t("rejectHint")}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((key) => {
              const text = t(`reasons.${key}`);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setReason(text)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors hover:border-primary/40 hover:bg-primary/5",
                    reason === text && "border-primary bg-primary/10 text-primary",
                  )}
                >
                  {text}
                </button>
              );
            })}
          </div>

          <Textarea
            value={reason}
            rows={3}
            maxLength={300}
            required
            placeholder={t("reasonPlaceholder")}
            onChange={(event) => setReason(event.target.value)}
          />

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
            <Button type="submit" variant="destructive" disabled={pending || !reason.trim()}>
              {pending && <Spinner data-icon="inline-start" />}
              {t("reject")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
