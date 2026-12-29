"use client";

import { useTranslations } from "next-intl";
import {
  IconArrowLeft,
  IconChevronLeft,
  IconEye,
  IconEyeOff,
  IconPlus,
  IconTrash,
} from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { SchemaForm } from "./schema-form";
import { blockLabel } from "./section-tree";
import { WidgetIcon } from "./widget-icon";
import type { PageBlock, PageSection, ThemeWidget } from "@/lib/types/platforms";

interface Props {
  section: PageSection;
  widget?: ThemeWidget;
  block: PageBlock | null;
  busy: boolean;
  removable?: boolean;
  onBack: () => void;
  onSectionSettings: (settings: Record<string, unknown>) => void;
  onBlockSettings: (blockId: string, settings: Record<string, unknown>) => void;
  onToggle: () => void;
  onRemoveSection: () => void;
  onRemoveBlock: (blockId: string) => void;
  onSelectBlock: (blockId: string) => void;
  onAddBlock: (type: string) => void;
}

export function Inspector({
  section,
  widget,
  block,
  busy,
  removable = true,
  onBack,
  onSectionSettings,
  onBlockSettings,
  onToggle,
  onRemoveSection,
  onRemoveBlock,
  onSelectBlock,
  onAddBlock,
}: Props) {
  const t = useTranslations("theme");

  const blockSchema = block ? widget?.blockSchemas?.[block.type] : undefined;
  const title = block
    ? (blockSchema?.name ?? block.type)
    : (widget?.name ?? section.widget);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b px-2 py-2">
        <Button
          size="icon"
          variant="ghost"
          className="size-7 shrink-0"
          aria-label={t("back")}
          onClick={onBack}
        >
          <IconArrowLeft className="size-4 rtl:rotate-180" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          {!block && (
            <WidgetIcon className="size-[18px]" />
          )}
          <p className="min-w-0 truncate text-sm font-medium">{title}</p>
        </div>

        {block ? (
          <Button
            size="icon"
            variant="ghost"
            className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
            aria-label={t("remove")}
            disabled={busy}
            onClick={() => onRemoveBlock(block.id)}
          >
            <IconTrash className="size-4" />
          </Button>
        ) : (
          <>
            <Button
              size="icon"
              variant="ghost"
              className="size-7 shrink-0 text-muted-foreground"
              aria-label={section.visible ? t("hide") : t("show")}
              disabled={busy}
              onClick={onToggle}
            >
              {section.visible ? (
                <IconEye className="size-4" />
              ) : (
                <IconEyeOff className="size-4" />
              )}
            </Button>
            {removable && (
              <Button
                size="icon"
                variant="ghost"
                className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                aria-label={t("remove")}
                disabled={busy}
                onClick={onRemoveSection}
              >
                <IconTrash className="size-4" />
              </Button>
            )}
          </>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {block && blockSchema ? (
          <SchemaForm
            key={block.id}
            schema={blockSchema.settingsSchema}
            values={block.settings}
            disabled={busy}
            onCommit={(settings) => onBlockSettings(block.id, settings)}
          />
        ) : widget ? (
          <>
            <SchemaForm
              key={section.id}
              schema={widget.settingsSchema}
              values={section.settings}
              disabled={busy}
              onCommit={onSectionSettings}
            />
            <BlockList
              section={section}
              widget={widget}
              busy={busy}
              onSelect={onSelectBlock}
              onRemove={onRemoveBlock}
              onAdd={onAddBlock}
            />
          </>
        ) : (
          <p className="text-xs text-destructive">{t("unknownWidget")}</p>
        )}
      </div>
    </div>
  );
}

function BlockList({
  section,
  widget,
  busy,
  onSelect,
  onRemove,
  onAdd,
}: {
  section: PageSection;
  widget: ThemeWidget;
  busy: boolean;
  onSelect: (blockId: string) => void;
  onRemove: (blockId: string) => void;
  onAdd: (type: string) => void;
}) {
  const t = useTranslations("theme");
  const types = Object.entries(widget.blockSchemas ?? {});
  if (!types.length) return null;

  return (
    <section className="mt-5 border-t pt-4">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium">{t("blocks")}</p>
        <span className="text-xs text-muted-foreground">{section.blocks.length.toLocaleString()}</span>
      </div>

      {section.blocks.length ? (
        <ul className="space-y-1">
          {section.blocks.map((block) => {
            const label = blockLabel(block, widget.blockSchemas?.[block.type]?.name ?? block.type);
            return (
              <li key={block.id} className="group/item flex items-center gap-1 rounded-lg border bg-card">
                <button
                  type="button"
                  onClick={() => onSelect(block.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-start text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <IconChevronLeft className="size-3.5 shrink-0 text-muted-foreground ltr:rotate-180" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRemove(block.id)}
                  aria-label={`${t("remove")}: ${label}`}
                  title={t("remove")}
                  className="me-1 grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <IconTrash className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{t("blocksEmpty")}</p>
      )}

      <div className="mt-2 space-y-1">
        {types.map(([type, schema]) => (
          <Button
            key={type}
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => onAdd(type)}
            className="w-full justify-start gap-1.5"
          >
            <IconPlus className="size-3.5" />
            {t("addNamed", { name: schema.name ?? type })}
          </Button>
        ))}
      </div>
    </section>
  );
}
