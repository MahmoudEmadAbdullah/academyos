"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { IconBold, IconItalic, IconLink } from "@easy-edu/icons";
import { cn } from "cn";

import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

export function InlineField({
  value,
  onChange,
  placeholder,
  rows = 3,
  maxLength,
  disabled,
  className,
  autoFocus,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  disabled?: boolean;
  className?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
}) {
  const t = useTranslations("blog.editor");
  const ref = useRef<HTMLTextAreaElement>(null);

  const wrap = (before: string, after: string, fallback: string) => {
    const field = ref.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const chosen = value.slice(start, end) || fallback;
    const next = `${value.slice(0, start)}${before}${chosen}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + before.length, start + before.length + chosen.length);
    });
  };

  const link = () => {
    const href = window.prompt(t("linkPrompt"), "https://");
    if (!href || href === "https://") return;
    wrap("[", `](${href.trim()})`, t("linkText"));
  };

  return (
    <div className={cn("group/inline relative", className)}>
      {!disabled && (
        <div className="absolute end-2 top-2 z-10 flex gap-0.5 rounded-md border bg-background/90 p-0.5 opacity-0 shadow-sm transition-opacity group-focus-within/inline:opacity-100 group-hover/inline:opacity-100">
          <ToolbarButton label={t("bold")} onClick={() => wrap("**", "**", t("boldText"))}>
            <IconBold className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton label={t("italic")} onClick={() => wrap("*", "*", t("italicText"))}>
            <IconItalic className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton label={t("link")} onClick={link}>
            <IconLink className="size-3.5" />
          </ToolbarButton>
        </div>
      )}
      <Textarea
        ref={ref}
        value={value}
        rows={rows}
        maxLength={maxLength}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-0 resize-y pe-24 leading-7"
      />
    </div>
  );
}

function ToolbarButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="grid size-7 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {children}
    </button>
  );
}
