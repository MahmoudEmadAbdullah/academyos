"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

export function TextComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  min,
  max,
  placeholder,
  submitLabel,
  pending,
  error,
  compact,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  min: number;
  max: number;
  placeholder: string;
  submitLabel: string;
  pending?: boolean;
  error?: string | null;
  compact?: boolean;
  autoFocus?: boolean;
}) {
  const t = useTranslations("community.composer");
  const length = value.trim().length;
  const ready = length >= min && length <= max;

  return (
    <div className="space-y-2">
      <Textarea
        value={value}
        autoFocus={autoFocus}
        maxLength={max + 200}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && ready && !pending) {
            event.preventDefault();
            onSubmit();
          }
        }}
        placeholder={placeholder}
        dir="auto"
        className={cn("resize-y bg-background leading-relaxed", compact ? "min-h-16" : "min-h-36")}
      />
      <div className="flex flex-wrap items-center gap-2">
        {!compact && <p className="text-xs text-muted-foreground">{t("formatHint")}</p>}
        <span dir="ltr" className={cn("ms-auto text-xs tabular-nums", length > max ? "text-destructive" : "text-muted-foreground")}>
          {length} / {max}
        </span>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
        <Button size="sm" disabled={!ready || pending} onClick={onSubmit}>
          {submitLabel}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
