"use client";

import { useCallback, useRef, useState } from "react";

export type EditStep = { undo: () => void; redo: () => void };

const LIMIT = 50;

export function useEditHistory() {
  const past = useRef<EditStep[]>([]);
  const future = useRef<EditStep[]>([]);
  const [flags, setFlags] = useState({ canUndo: false, canRedo: false });

  const sync = useCallback(
    () => setFlags({ canUndo: past.current.length > 0, canRedo: future.current.length > 0 }),
    [],
  );

  const record = useCallback(
    (step: EditStep) => {
      past.current = [...past.current, step].slice(-LIMIT);
      future.current = [];
      sync();
    },
    [sync],
  );

  const undo = useCallback(() => {
    const step = past.current.pop();
    if (!step) return;
    future.current.push(step);
    sync();
    step.undo();
  }, [sync]);

  const redo = useCallback(() => {
    const step = future.current.pop();
    if (!step) return;
    past.current.push(step);
    sync();
    step.redo();
  }, [sync]);

  const clear = useCallback(() => {
    past.current = [];
    future.current = [];
    sync();
  }, [sync]);

  return { ...flags, record, undo, redo, clear };
}
