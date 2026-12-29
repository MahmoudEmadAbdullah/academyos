"use client";

import { useTranslations } from "next-intl";
import {
  IconArrowDown,
  IconArrowUp,
  IconEye,
  IconEyeOff,
  IconTrash,
  IconX,
} from "@easy-edu/icons";

import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { WidgetIcon } from "./widget-icon";
import type { PageSection, ThemeWidget } from "@/lib/types/platforms";

const TOOL = "size-8 shrink-0 rounded-xl text-white/75 hover:bg-white/14 hover:text-white";

interface Props {
  section: PageSection;
  widget?: ThemeWidget;
  index: number;
  total: number;
  busy: boolean;
  onMove: (delta: number) => void;
  onToggle: () => void;
  onRemove: () => void;
  onClose: () => void;
}

export function SectionToolbar({
  section,
  widget,
  index,
  total,
  busy,
  onMove,
  onToggle,
  onRemove,
  onClose,
}: Props) {
  const t = useTranslations("theme");

  return (
    <div
      role="toolbar"
      aria-label={widget?.name ?? section.widget}
      className="dark flex items-center gap-0.5 rounded-2xl border border-white/10 bg-[#080D16]/88 p-1.5 text-white shadow-xl shadow-black/30 backdrop-blur-md"
    >
      <div className="flex min-w-0 items-center gap-2 ps-2 pe-1.5">
        <WidgetIcon className="size-[18px]" />
        <span className="max-w-[10rem] truncate text-xs font-medium">
          {widget?.name ?? section.widget}
        </span>
        {!section.visible && (
          <Badge variant="muted" size="sm">
            {t("hidden")}
          </Badge>
        )}
      </div>

      <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden="true" />

      <Button
        size="icon"
        variant="ghost"
        className={TOOL}
        aria-label={t("moveUp")}
        disabled={busy || index <= 0}
        onClick={() => onMove(-1)}
      >
        <IconArrowUp className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className={TOOL}
        aria-label={t("moveDown")}
        disabled={busy || index < 0 || index >= total - 1}
        onClick={() => onMove(1)}
      >
        <IconArrowDown className="size-4" />
      </Button>

      <Button
        size="icon"
        variant="ghost"
        className={TOOL}
        aria-label={section.visible ? t("hide") : t("show")}
        disabled={busy}
        onClick={onToggle}
      >
        {section.visible ? <IconEye className="size-4" /> : <IconEyeOff className="size-4" />}
      </Button>

      <Button
        size="icon"
        variant="ghost"
        className={cn(TOOL, "hover:bg-[#F87A60]/25 hover:text-[#FFC2B5]")}
        aria-label={t("remove")}
        disabled={busy}
        onClick={onRemove}
      >
        <IconTrash className="size-4" />
      </Button>

      <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden="true" />

      <Button
        size="icon"
        variant="ghost"
        className={TOOL}
        aria-label={t("close")}
        onClick={onClose}
      >
        <IconX className="size-4" />
      </Button>
    </div>
  );
}
