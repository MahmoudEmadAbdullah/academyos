"use client";

import { useState } from "react";
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";

export function useSortableList<T extends { id: string }>(
  items: T[],
  onCommit: (orderedIds: string[]) => void,
  onPreview?: (orderedIds: string[], activeId?: string) => void,
) {
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);

  const serverIds = items.map((item) => item.id);

  if (localOrder && sameOrder(localOrder, serverIds)) {
    setLocalOrder(null);
  }

  const ordered = localOrder
    ? (localOrder.map((id) => items.find((item) => item.id === id)).filter(Boolean) as T[])
    : items;

  const ids = ordered.map((item) => item.id);

  const nextOrder = (activeId: string, overId: string): string[] | null => {
    const from = ids.indexOf(activeId);
    const to = ids.indexOf(overId);
    if (from < 0 || to < 0 || from === to) return null;
    return arrayMove(ids, from, to);
  };

  return {
    items: ordered,
    ids,

    onDragOver: ({ active, over }: DragOverEvent) => {
      if (!over || !onPreview) return;
      const next = nextOrder(String(active.id), String(over.id));
      if (next) onPreview(next, String(active.id));
    },

    onDragEnd: ({ active, over }: DragEndEvent) => {
      if (!over) return onPreview?.(serverIds);
      const next = nextOrder(String(active.id), String(over.id));
      if (!next) return;
      setLocalOrder(next);
      onCommit(next);
    },

    onDragCancel: () => onPreview?.(serverIds),
  };
}

const sameOrder = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((id, index) => id === b[index]);

export function useDragSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}
