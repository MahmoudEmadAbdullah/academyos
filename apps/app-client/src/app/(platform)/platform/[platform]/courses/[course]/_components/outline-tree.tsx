"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconArrowsMove,
  IconChevronDown,
  IconDots,
  IconFolder,
  IconGripVertical,
  IconFiles,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@easy-edu/icons";
import { cn } from "cn";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { useDragSensors, useSortableList } from "@/hooks/core/use-sortable-list";
import type { CourseSection } from "@/lib/types/platforms";

import { moveTargets, type TreeNode } from "../_utils/course-tree";
import { LessonKindIcon } from "./lesson-kind-icon";

export interface OutlineActions {
  selectLesson: (lessonId: string) => void;
  reorder: (parent: string | null, orderedKeys: string[]) => void;
  addLesson: (parent: string | null) => void;
  addSection: (parent: string | null) => void;
  rename: (section: CourseSection) => void;
  remove: (node: TreeNode) => void;
  move: (node: TreeNode, target: string | null) => void;
}

interface Props {
  nodes: TreeNode[];
  sections: CourseSection[];
  selectedLesson: string | null;
  numbers: Map<string, number>;
  editable: boolean;
  actions: OutlineActions;
}

export function OutlineTree({ nodes, sections, selectedLesson, numbers, editable, actions }: Props) {
  return (
    <Branch
      parent={null}
      nodes={nodes}
      sections={sections}
      selectedLesson={selectedLesson}
      numbers={numbers}
      editable={editable}
      actions={actions}
    />
  );
}

function Branch({
  parent,
  nodes,
  ...rest
}: Props & { parent: string | null }) {
  const sortable = useSortableList(nodes, (keys) => rest.actions.reorder(parent, keys));
  const sensors = useDragSensors();

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={sortable.onDragEnd}
      onDragCancel={sortable.onDragCancel}
    >
      <SortableContext items={sortable.ids} strategy={verticalListSortingStrategy}>
        <ul className="space-y-1">
          {sortable.items.map((node) => (
            <NodeRow key={node.id} node={node} {...rest} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function NodeRow({
  node,
  sections,
  selectedLesson,
  numbers,
  editable,
  actions,
}: Omit<Props, "nodes"> & { node: TreeNode }) {
  const t = useTranslations("courses");
  const [open, setOpen] = useState(true);

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: node.id, disabled: !editable });

  const style = { transform: CSS.Translate.toString(transform), transition };

  const selected = node.type === "LESSON" && node.lesson._id === selectedLesson;

  return (
    <li ref={setNodeRef} style={style} className={cn(isDragging && "relative z-10 opacity-80")}>
      <div
        {...listeners}
        className={cn(
          "group relative flex items-center gap-1.5 rounded-xl border px-1.5 text-sm transition-colors",
          node.type === "SECTION" ? "bg-muted/50 py-2 font-semibold" : "py-2",
          selected
            ? "border-primary/40 bg-primary/8 shadow-sm before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-primary"
            : "border-transparent hover:bg-muted/60",
        )}
      >
        {editable && (
          <button
            ref={setActivatorNodeRef}
            {...attributes}
            type="button"
            aria-label={t("moveTo")}
            className="grid size-6 shrink-0 cursor-grab place-items-center rounded text-muted-foreground/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <IconGripVertical className="size-4" />
          </button>
        )}

        {node.type === "SECTION" ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-start"
            aria-expanded={open}
          >
            <IconChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90 rtl:rotate-90")} />
            <span className="truncate">{node.section.title}</span>
            <span className="ms-auto shrink-0 rounded-full bg-background px-2 text-xs font-normal text-muted-foreground tabular-nums">
              {t("lessons", { count: countLessons(node) })}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => actions.selectLesson(node.lesson._id)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
          >
            <span className={cn("w-5 shrink-0 text-center text-xs tabular-nums", selected ? "font-semibold text-primary" : "text-muted-foreground")}>
              {numbers.get(node.lesson._id)}
            </span>
            <LessonKindIcon kind={node.lesson.kind} className={cn("size-4 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className={cn("truncate", selected && "font-medium")}>{node.lesson.title}</span>
                {node.lesson.attachments.length > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-muted-foreground" title={t("editor.attachments")}>
                    <IconFiles className="size-3" />
                    {node.lesson.attachments.length}
                  </span>
                )}
              </span>
              {(node.lesson.preview || !node.lesson.ready) && (
                <span className="flex flex-wrap gap-1 pt-0.5">
                  {!node.lesson.ready && (
                    <Badge variant="warning" title={t("notReadyHint")} className="h-4 px-1.5 text-[10px]">
                      {t("notReady")}
                    </Badge>
                  )}
                  {node.lesson.preview && (
                    <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                      {t("preview")}
                    </Badge>
                  )}
                </span>
              )}
            </span>
            <span
              aria-hidden="true"
              title={node.lesson.ready ? t("ready") : t("notReadyHint")}
              className={cn("size-2 shrink-0 rounded-full", node.lesson.ready ? "bg-success" : "bg-warning")}
            />
          </button>
        )}

        {editable && <NodeMenu node={node} sections={sections} actions={actions} />}
      </div>

      {node.type === "SECTION" && open && (
        <div className="ms-3 mt-1 border-s ps-2">
          {node.children.length > 0 && (
            <Branch
              parent={node.section._id}
              nodes={node.children}
              sections={sections}
              selectedLesson={selectedLesson}
              numbers={numbers}
              editable={editable}
              actions={actions}
            />
          )}
          {editable && (
            <button
              type="button"
              onClick={() => actions.addLesson(node.section._id)}
              className="mt-1 flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <IconPlus className="size-3.5" />
              {t("addLessonHere")}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function NodeMenu({
  node,
  sections,
  actions,
}: {
  node: TreeNode;
  sections: CourseSection[];
  actions: OutlineActions;
}) {
  const t = useTranslations("courses");
  const targets = moveTargets(node, sections);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("moveTo")}
        className="inline-grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground opacity-60 outline-none transition hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 group-hover:opacity-100 aria-expanded:bg-muted aria-expanded:opacity-100"
      >
        <IconDots className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {node.type === "SECTION" && (
          <>
            <DropdownMenuItem onClick={() => actions.addLesson(node.section._id)}>
              <IconPlus />
              {t("addLessonHere")}
            </DropdownMenuItem>
            {!node.section.parent && (
              <DropdownMenuItem onClick={() => actions.addSection(node.section._id)}>
                <IconFolder />
                {t("addSubsection")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => actions.rename(node.section)}>
              <IconPencil />
              {t("rename")}
            </DropdownMenuItem>
          </>
        )}

        {targets.length > 0 && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <IconArrowsMove />
              {t("moveTo")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-52">
              {targets.map((target) => (
                <DropdownMenuItem key={target.id ?? "root"} onClick={() => actions.move(node, target.id)}>
                  {target.depth === 2 && <span aria-hidden="true" className="w-3 shrink-0" />}
                  {target.id ? target.title : t("moveRoot")}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => actions.remove(node)}>
          <IconTrash />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const countLessons = (node: TreeNode): number =>
  node.type === "LESSON" ? 1 : node.children.reduce((sum, child) => sum + countLessons(child), 0);
