"use client";

import { useState, type KeyboardEventHandler } from "react";
import { useTranslations } from "next-intl";
import {
  IconChevronDown,
  IconGripVertical,
  IconEyeOff,
  IconPlus,
  IconTrash,
} from "@easy-edu/icons";
import { cn } from "cn";
import {
  DndContext,
  closestCenter,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { WidgetIcon } from "./widget-icon";
import { useDragSensors, useSortableList } from "@/hooks/core/use-sortable-list";
import type { BlockSchema, PageBlock, PageSection, ThemeWidget } from "@/lib/types/platforms";

interface Props {
  sections: PageSection[];
  catalog: ThemeWidget[];
  selectedId: string | null;
  selectedBlockId: string | null;
  expandedId: string | null;
  busy: boolean;
  onSelect: (sectionId: string) => void;
  onExpand: (sectionId: string | null) => void;
  onReorder: (orderedIds: string[]) => void;
  onReorderPreview: (orderedIds: string[], activeId?: string) => void;
  onInsert: (index: number) => void;
  onToggle: (section: PageSection) => void;
  onSelectBlock: (sectionId: string, blockId: string) => void;
  onAddBlock: (sectionId: string, type: string) => void;
  onReorderBlocks: (sectionId: string, orderedIds: string[]) => void;
  onReorderBlocksPreview: (
    sectionId: string,
    orderedIds: string[],
    activeId?: string,
  ) => void;
  hoveredId: string | null;
  onHover: (sectionId: string | null) => void;
  onDropped?: (sectionId: string, blockId?: string) => void;
  onRemove: (section: PageSection) => void;
  onRemoveBlock: (sectionId: string, blockId: string) => void;
  removable?: boolean;
  reorderable?: boolean;
  insertable?: boolean;
}

export function SectionTree({
  sections,
  catalog,
  selectedId,
  selectedBlockId,
  expandedId,
  busy,
  onSelect,
  onExpand,
  onReorder,
  onReorderPreview,
  onInsert,
  onToggle,
  onSelectBlock,
  onAddBlock,
  onReorderBlocks,
  onReorderBlocksPreview,
  hoveredId,
  onHover,
  onRemove,
  onRemoveBlock,
  onDropped,
  removable = true,
  reorderable = true,
  insertable = true,
}: Props) {
  const sortable = useSortableList(sections, onReorder, onReorderPreview);
  const sensors = useDragSensors();
  const [dragging, setDragging] = useState(false);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragStart={() => setDragging(true)}
      onDragOver={sortable.onDragOver}
      onDragEnd={(event) => {
        setDragging(false);
        sortable.onDragEnd(event);
        if (event.over && event.active.id !== event.over.id) onDropped?.(String(event.active.id));
      }}
      onDragCancel={() => {
        setDragging(false);
        sortable.onDragCancel();
      }}
    >
      <SortableContext items={sortable.ids} strategy={verticalListSortingStrategy}>
        <div className="space-y-0.5">
          {sortable.items.map((section, index) => {
            const widget = catalog.find((item) => item.key === section.widget);
            const blockTypes = Object.entries(widget?.blockSchemas ?? {}) as [
              string,
              BlockSchema,
            ][];

            return (
              <div key={section.id} className="group/gap relative">
                {index === 0 && (
                  <InsertLine index={0} hidden={dragging || !insertable} onInsert={onInsert} top />
                )}
                <SectionRow
                  section={section}
                  widget={widget}
                  blockTypes={blockTypes}
                  expanded={expandedId === section.id}
                  selectedId={selectedId}
                  selectedBlockId={selectedBlockId}
                  hoveredId={hoveredId}
                  busy={busy}
                  onSelect={onSelect}
                  onExpand={onExpand}
                  onToggle={onToggle}
                  onHover={onHover}
                  onSelectBlock={onSelectBlock}
                  onAddBlock={onAddBlock}
                  onReorderBlocks={onReorderBlocks}
                  onReorderBlocksPreview={onReorderBlocksPreview}
                  onRemove={removable ? onRemove : undefined}
                  onRemoveBlock={onRemoveBlock}
                  onDropped={onDropped}
                  draggable={reorderable}
                />
                <InsertLine index={index + 1} hidden={dragging || !insertable} onInsert={onInsert} />
              </div>
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function InsertLine({
  index,
  hidden,
  onInsert,
  top = false,
}: {
  index: number;
  hidden: boolean;
  onInsert: (index: number) => void;
  top?: boolean;
}) {
  const t = useTranslations("theme");
  if (hidden) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-1 z-10 flex h-[18px] items-center gap-2",
        "opacity-0 transition-opacity focus-within:opacity-100 group-hover/gap:opacity-100",
        top ? "-top-[10px]" : "-bottom-[10px]",
      )}
    >
      <span className="h-px flex-1 bg-primary/25" aria-hidden="true" />
      <button
        type="button"
        onClick={() => onInsert(index)}
        className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-primary/30 bg-background px-2.5 py-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-accent"
      >
        <IconPlus className="size-3 [stroke-width:2.5]" />
        {t("addHere")}
      </button>
      <span className="h-px flex-1 bg-primary/25" aria-hidden="true" />
    </div>
  );
}

function SectionRow({
  section,
  widget,
  blockTypes,
  expanded,
  selectedId,
  selectedBlockId,
  hoveredId,
  busy,
  onSelect,
  onExpand,
  onToggle,
  onHover,
  onSelectBlock,
  onAddBlock,
  onReorderBlocks,
  onReorderBlocksPreview,
  onRemove,
  onRemoveBlock,
  onDropped,
  draggable,
}: {
  section: PageSection;
  widget?: ThemeWidget;
  blockTypes: [string, BlockSchema][];
  expanded: boolean;
  onRemove?: (section: PageSection) => void;
  onRemoveBlock: (sectionId: string, blockId: string) => void;
  onDropped?: (sectionId: string, blockId?: string) => void;
  draggable: boolean;
  selectedId: string | null;
  selectedBlockId: string | null;
  hoveredId: string | null;
  busy: boolean;
  onSelect: (sectionId: string) => void;
  onExpand: (sectionId: string | null) => void;
  onToggle: (section: PageSection) => void;
  onHover: (sectionId: string | null) => void;
  onSelectBlock: (sectionId: string, blockId: string) => void;
  onAddBlock: (sectionId: string, type: string) => void;
  onReorderBlocks: (sectionId: string, orderedIds: string[]) => void;
  onReorderBlocksPreview: (
    sectionId: string,
    orderedIds: string[],
    activeId?: string,
  ) => void;
}) {
  const t = useTranslations("theme");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id, disabled: !draggable });

  return (
    <div>
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        {...listeners}
        onMouseEnter={() => onHover(section.id)}
        onMouseLeave={() => onHover(null)}
        className={cn(
          "group flex items-center gap-1 rounded-lg py-1 pe-1.5 ps-0.5 transition-all",
          section.id === selectedId && !selectedBlockId
            ? "bg-accent text-accent-foreground shadow-[inset_2px_0_0_var(--primary)]"
            : section.id === hoveredId
              ? "bg-muted"
              : "hover:bg-muted",
          !section.visible && "opacity-55",
          isDragging && "z-10 border-s-2 border-primary bg-accent",
        )}
      >
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          onKeyDown={listeners?.onKeyDown as KeyboardEventHandler<HTMLButtonElement>}
          aria-label={`${t("dragHandle")}: ${widget?.name ?? section.widget}`}
          className="grid size-4 shrink-0 cursor-grab place-items-center rounded text-muted-foreground/0 transition-colors group-hover:text-muted-foreground/70 focus-visible:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:cursor-grabbing"
        >
          <IconGripVertical className="size-4" aria-hidden="true" />
        </button>

        {blockTypes.length > 0 ? (
          <button
            type="button"
            aria-label={expanded ? t("collapse") : t("expand")}
            aria-expanded={expanded}
            onClick={() => onExpand(expanded ? null : section.id)}
            className="grid size-4 shrink-0 place-items-center text-muted-foreground"
          >
            <IconChevronDown
              className={cn(
                "size-3 transition-transform",
                !expanded && "rotate-90 rtl:-rotate-90",
              )}
            />
          </button>
        ) : (
          <span className="size-4 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={() => onSelect(section.id)}
          className="flex min-w-0 flex-1 items-center gap-2 text-start text-[13px]"
        >
          <WidgetIcon className="size-[18px]" />
          <span
            className={cn(
              "truncate",
              section.id === selectedId && !selectedBlockId ? "font-semibold" : "font-medium",
              !section.visible && "line-through decoration-muted-foreground/50",
            )}
          >
            {widget?.name ?? section.widget}
          </span>
        </button>

        <Button
          size="icon"
          variant="ghost"
          className={cn(
            "size-6 shrink-0 text-muted-foreground transition-opacity hover:text-foreground",
            section.visible && "opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
          )}
          aria-label={section.visible ? t("hide") : t("show")}
          title={section.visible ? t("hide") : t("show")}
          disabled={busy}
          onClick={() => onToggle(section)}
        >
          <IconEyeOff className="size-3.5" />
        </Button>

        {onRemove && (
          <Button
            size="icon"
            variant="ghost"
            className="size-6 shrink-0 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
            aria-label={`${t("remove")}: ${widget?.name ?? section.widget}`}
            title={t("remove")}
            disabled={busy}
            onClick={() => onRemove(section)}
          >
            <IconTrash className="size-3.5" />
          </Button>
        )}
      </div>

      {expanded && (
        <BlockList
          section={section}
          widget={widget}
          blockTypes={blockTypes}
          selectedBlockId={selectedBlockId}
          busy={busy}
          onSelectBlock={onSelectBlock}
          onAddBlock={onAddBlock}
          onReorder={(ids) => onReorderBlocks(section.id, ids)}
          onReorderPreview={(ids, activeId) =>
            onReorderBlocksPreview(section.id, ids, activeId)
          }
          onRemoveBlock={(blockId) => onRemoveBlock(section.id, blockId)}
          onDropped={(blockId) => onDropped?.(section.id, blockId)}
        />
      )}
    </div>
  );
}

function BlockList({
  section,
  widget,
  blockTypes,
  selectedBlockId,
  busy,
  onSelectBlock,
  onAddBlock,
  onReorder,
  onReorderPreview,
  onRemoveBlock,
  onDropped,
}: {
  section: PageSection;
  widget?: ThemeWidget;
  blockTypes: [string, BlockSchema][];
  selectedBlockId: string | null;
  onRemoveBlock: (blockId: string) => void;
  onDropped?: (blockId: string) => void;
  busy: boolean;
  onSelectBlock: (sectionId: string, blockId: string) => void;
  onAddBlock: (sectionId: string, type: string) => void;
  onReorder: (orderedIds: string[]) => void;
  onReorderPreview: (orderedIds: string[], activeId?: string) => void;
}) {
  const t = useTranslations("theme");
  const sortable = useSortableList(section.blocks, onReorder, onReorderPreview);
  const sensors = useDragSensors();

  return (
    <div className="ms-[26px] space-y-0.5 border-s ps-3">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={(event) => {
          sortable.onDragEnd(event);
          if (event.over && event.active.id !== event.over.id) onDropped?.(String(event.active.id));
        }}
      >
        <SortableContext items={sortable.ids} strategy={verticalListSortingStrategy}>
          {sortable.items.map((block) => (
            <BlockRow
              key={block.id}
              block={block}
              label={blockLabel(block, widget?.blockSchemas?.[block.type]?.name ?? block.type)}
              selected={block.id === selectedBlockId}
              busy={busy}
              onSelect={() => onSelectBlock(section.id, block.id)}
              onRemove={() => onRemoveBlock(block.id)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {blockTypes.map(([type, schema]) => (
        <Button
          key={type}
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={() => onAddBlock(section.id, type)}
          className="h-7 w-full justify-start gap-1.5 px-2 text-[12px] text-muted-foreground"
        >
          <IconPlus className="size-3" />
          {t("addNamed", { name: schema.name ?? type })}
        </Button>
      ))}
    </div>
  );
}

function BlockRow({
  block,
  label,
  selected,
  busy,
  onSelect,
  onRemove,
}: {
  block: PageBlock;
  label: string;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations("theme");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...listeners}
      className={cn(
        "group/block relative flex items-center gap-1.5 rounded-md py-1 pe-1.5 ps-0.5 transition-colors",
        "before:pointer-events-none before:absolute before:-start-3 before:top-1/2 before:h-px before:w-2.5 before:bg-border",
        selected
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        isDragging && "z-10 border-s-2 border-primary bg-accent",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        onKeyDown={listeners?.onKeyDown as KeyboardEventHandler<HTMLButtonElement>}
        aria-label={`${t("dragHandle")}: ${label}`}
        className="grid size-3.5 shrink-0 cursor-grab place-items-center rounded text-muted-foreground/0 transition-colors group-hover/block:text-muted-foreground/70 focus-visible:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:cursor-grabbing"
      >
        <IconGripVertical className="size-3.5" aria-hidden="true" />
      </button>
      <WidgetIcon className="size-3" />
      <button
        type="button"
        onClick={onSelect}
        className="min-w-0 flex-1 truncate text-start text-[12.5px]"
      >
        {label}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onRemove}
        aria-label={`${t("remove")}: ${label}`}
        title={t("remove")}
        className="grid size-5 shrink-0 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover/block:opacity-100"
      >
        <IconTrash className="size-3" />
      </button>
    </div>
  );
}

export function blockLabel(block: PageBlock, fallback: string): string {
  for (const key of ["title", "name", "question", "label", "quote", "caption", "value"]) {
    const value = block.settings[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return fallback;
}
