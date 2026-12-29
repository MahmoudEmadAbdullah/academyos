"use client";

import { useTranslations } from "next-intl";
import { IconAlertCircleFilled, IconX } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";

export function ErrorStrip({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  const t = useTranslations("theme");

  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex shrink-0 items-center gap-2 border-b border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <IconAlertCircleFilled className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 truncate" title={message}>
        {message}
      </p>
      <Button
        size="icon"
        variant="ghost"
        className="size-6 shrink-0 text-destructive hover:bg-destructive/15 hover:text-destructive"
        aria-label={t("dismiss")}
        onClick={onDismiss}
      >
        <IconX className="size-3.5" />
      </Button>
    </div>
  );
}
