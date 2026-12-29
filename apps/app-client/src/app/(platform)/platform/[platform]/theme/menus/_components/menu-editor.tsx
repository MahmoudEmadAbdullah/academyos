"use client";

import { useState, type KeyboardEventHandler } from "react";
import { useTranslations } from "next-intl";
import { IconCornerDownLeft, IconGripVertical, IconPencil, IconPlus, IconTrash } from "@easy-edu/icons";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { useDragSensors, useSortableList } from "@/hooks/core/use-sortable-list";

import type { Menu, MenuNode, MenuTargets } from "../_hooks/use-menus";
import { useMenuActions } from "../_hooks/use-menus";
import { ITEM_TYPES, MenuItemDialog } from "./menu-item-dialog";
import { MENU_HANDLE_PATTERN } from "@academyos/constants";

export function MenuEditor({
  menu,
  targets,
  onSaved,
  onDeleted,
}: {
  menu: Menu | null;
  targets?: MenuTargets;
  onSaved: (menu: Menu) => void;
  onDeleted: () => void;
}) {
  const t = useTranslations("menus");
  const confirm = useConfirm();
  const { save, remove } = useMenuActions();

  const [title, setTitle] = useState(menu?.title ?? "");
  const [handle, setHandle] = useState(menu?.handle ?? "");
  const [items, setItems] = useState<MenuNode[]>(menu?.items ?? []);
  const [dirty, setDirty] = useState(false);
  const [editing, setEditing] = useState<{ parent: string | null; item: MenuNode | null } | null>(null);

  const change = (next: MenuNode[]) => {
    setItems(next);
    setDirty(true);
  };

  const describe = (item: MenuNode): string => {
    switch (item.type) {
      case "COURSE":
        return targets?.courses.find((course) => course._id === item.value)?.title ?? t("missingCourse");
      case "PAGE": {
        const page = targets?.pages.find((entry) => entry.key === item.value);
        return page ? `${page.title} · ${page.slug}` : t("missingPage");
      }
      case "URL":
        return item.value ?? "";
      default:
        return t(`types.${item.type}`);
    }
  };

  const upsert = (parent: string | null, next: MenuNode) => {
    const replaceIn = (list: MenuNode[]) => {
      const index = list.findIndex((entry) => entry.id === next.id);
      return index >= 0 ? list.map((entry) => (entry.id === next.id ? next : entry)) : [...list, next];
    };
    change(
      parent === null
        ? replaceIn(items)
        : items.map((entry) => (entry.id === parent ? { ...entry, children: replaceIn(entry.children ?? []) } : entry)),
    );
  };

  const removeItem = (id: string) =>
    change(
      items
        .filter((entry) => entry.id !== id)
        .map((entry) => ({ ...entry, children: (entry.children ?? []).filter((child) => child.id !== id) })),
    );

  const indent = (id: string) => {
    const index = items.findIndex((entry) => entry.id === id);
    if (index <= 0) return;
    const item = items[index];
    const parent = items[index - 1];
    const moved = { ...item, children: [] };
    change(
      items
        .filter((entry) => entry.id !== id)
        .map((entry) =>
          entry.id === parent.id ? { ...entry, children: [...(entry.children ?? []), moved, ...(item.children ?? [])] } : entry,
        ),
    );
  };

  const outdent = (parentId: string, id: string) => {
    const parentIndex = items.findIndex((entry) => entry.id === parentId);
    const child = items[parentIndex]?.children?.find((entry) => entry.id === id);
    if (!child) return;
    const next = items.map((entry) =>
      entry.id === parentId ? { ...entry, children: (entry.children ?? []).filter((entry2) => entry2.id !== id) } : entry,
    );
    next.splice(parentIndex + 1, 0, { ...child, children: [] });
    change(next);
  };

  const handleOk = MENU_HANDLE_PATTERN.test(handle.trim());
  const canSave = dirty && title.trim() && handleOk && !save.isPending;

  const submit = () =>
    save.mutate(
      { menu: menu?._id ?? null, title: title.trim(), handle: handle.trim(), items },
      {
        onSuccess: (saved) => {
          setDirty(false);
          setItems(saved.items);
          onSaved(saved);
        },
      },
    );

  const destroy = async () => {
    if (!menu) return;
    const ok = await confirm({
      title: t("deleteTitle", { title: menu.title }),
      description: t("deleteHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) remove.mutate(menu._id, { onSuccess: onDeleted });
  };

  return (
    <div className="flex min-h-0 flex-col rounded-xl border bg-card">
      <div className="grid grid-cols-1 gap-4 border-b p-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="menu-title">{t("menuTitle")}</FieldLabel>
          <Input
            id="menu-title"
            value={title}
            maxLength={60}
            placeholder={t("menuTitlePlaceholder")}
            onChange={(event) => {
              setTitle(event.target.value);
              setDirty(true);
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="menu-handle">{t("handle")}</FieldLabel>
          <Input
            id="menu-handle"
            dir="ltr"
            value={handle}
            maxLength={40}
            placeholder="main-menu"
            className="font-mono text-sm"
            onChange={(event) => {
              setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
              setDirty(true);
            }}
          />
          <FieldDescription className={cn(handle && !handleOk && "text-destructive")}>
            {handle && !handleOk ? t("handleInvalid") : t("handleHint")}
          </FieldDescription>
        </Field>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
        {items.length === 0 ? (
          <div className="grid place-items-center gap-2 py-12 text-center">
            <p className="text-sm text-muted-foreground">{t("emptyItems")}</p>
          </div>
        ) : (
          <SortableItems
            items={items}
            onReorder={(ids) => change(ids.map((id) => items.find((entry) => entry.id === id)!))}
            render={(item, index) => (
              <div>
                <ItemRow
                  item={item}
                  describe={describe(item)}
                  onEdit={() => setEditing({ parent: null, item })}
                  onRemove={() => removeItem(item.id)}
                  onIndent={index > 0 ? () => indent(item.id) : undefined}
                  onAddChild={() => setEditing({ parent: item.id, item: null })}
                />
                {(item.children ?? []).length > 0 && (
                  <div className="ms-7 mt-1 space-y-1 border-s ps-3">
                    <SortableItems
                      items={item.children ?? []}
                      onReorder={(ids) =>
                        change(
                          items.map((entry) =>
                            entry.id === item.id
                              ? { ...entry, children: ids.map((id) => (entry.children ?? []).find((child) => child.id === id)!) }
                              : entry,
                          ),
                        )
                      }
                      render={(child) => (
                        <ItemRow
                          item={child}
                          describe={describe(child)}
                          child
                          onEdit={() => setEditing({ parent: item.id, item: child })}
                          onRemove={() => removeItem(child.id)}
                          onOutdent={() => outdent(item.id, child.id)}
                        />
                      )}
                    />
                  </div>
                )}
              </div>
            )}
          />
        )}

        <Button variant="ghost" className="mt-2 w-full justify-center border border-dashed" onClick={() => setEditing({ parent: null, item: null })}>
          <IconPlus data-icon="inline-start" />
          {t("addItem")}
        </Button>
      </div>

      <div className="flex items-center gap-2 border-t p-4">
        {menu && (
          <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={remove.isPending} onClick={destroy}>
            <IconTrash data-icon="inline-start" />
            {t("delete")}
          </Button>
        )}
        {save.error && <p className="flex-1 truncate text-sm text-destructive">{save.error.message}</p>}
        <div className="ms-auto flex items-center gap-3">
          {dirty && <Badge variant="warning">{t("unsaved")}</Badge>}
          <Button disabled={!canSave} onClick={submit}>
            {save.isPending && <Spinner data-icon="inline-start" />}
            {menu ? t("save") : t("create")}
          </Button>
        </div>
      </div>

      <MenuItemDialog
        open={editing !== null}
        initial={editing?.item ?? null}
        targets={targets}
        onClose={() => setEditing(null)}
        onSubmit={(item) => {
          upsert(editing?.parent ?? null, item);
          setEditing(null);
        }}
      />
    </div>
  );
}

function SortableItems({
  items,
  onReorder,
  render,
}: {
  items: MenuNode[];
  onReorder: (ids: string[]) => void;
  render: (item: MenuNode, index: number) => React.ReactNode;
}) {
  const sortable = useSortableList(items, onReorder);
  const sensors = useDragSensors();

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={sortable.onDragEnd}>
      <SortableContext items={sortable.ids} strategy={verticalListSortingStrategy}>
        <div className="space-y-1">
          {sortable.items.map((item, index) => (
            <Sortable key={item.id} id={item.id}>
              {render(item, index)}
            </Sortable>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function Sortable({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10")}
      data-handle-ref=""
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        onKeyDown={listeners?.onKeyDown as KeyboardEventHandler<HTMLButtonElement>}
        aria-label="سحب"
        className="absolute start-1 top-3 grid size-5 cursor-grab place-items-center rounded text-muted-foreground/60 hover:text-muted-foreground active:cursor-grabbing"
      >
        <IconGripVertical className="size-4" />
      </button>
      {children}
    </div>
  );
}

function ItemRow({
  item,
  describe,
  child = false,
  onEdit,
  onRemove,
  onIndent,
  onOutdent,
  onAddChild,
}: {
  item: MenuNode;
  describe: string;
  child?: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onIndent?: () => void;
  onOutdent?: () => void;
  onAddChild?: () => void;
}) {
  const t = useTranslations("menus");
  const Icon = ITEM_TYPES.find((entry) => entry.type === item.type)?.icon ?? ITEM_TYPES[0].icon;

  return (
    <div className="group flex items-center gap-3 rounded-xl border bg-background py-2.5 pe-2 ps-8 transition-colors hover:border-primary/30">
      <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-start">
        <span className={cn("block truncate font-medium", child ? "text-[13px]" : "text-sm")}>{item.title}</span>
        <span dir="auto" className="block truncate text-xs text-muted-foreground">
          {describe}
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        {onAddChild && (
          <Button size="icon-sm" variant="ghost" aria-label={t("addChild")} title={t("addChild")} onClick={onAddChild}>
            <IconPlus />
          </Button>
        )}
        {onIndent && (
          <Button size="icon-sm" variant="ghost" aria-label={t("indent")} title={t("indent")} onClick={onIndent}>
            <IconCornerDownLeft className="rtl:-scale-x-100" />
          </Button>
        )}
        {onOutdent && (
          <Button size="icon-sm" variant="ghost" aria-label={t("outdent")} title={t("outdent")} onClick={onOutdent}>
            <IconCornerDownLeft className="rotate-180 rtl:-scale-x-100" />
          </Button>
        )}
        <Button size="icon-sm" variant="ghost" aria-label={t("edit")} title={t("edit")} onClick={onEdit}>
          <IconPencil />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          className="hover:bg-destructive/10 hover:text-destructive"
          aria-label={t("remove")}
          title={t("remove")}
          onClick={onRemove}
        >
          <IconTrash />
        </Button>
      </div>
    </div>
  );
}
