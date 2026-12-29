"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  ALIVE_EVERY_MS,
  EDITOR_SOURCE,
  isPreviewMessage,
  type PreviewSection,
} from "@academyos/preview-bridge";

const ALIVE_TTL_MS = ALIVE_EVERY_MS * 2 + 1_000;

type BridgeOptions = {
  onSelect?: (sectionId: string, blockId?: string) => void;
  onHover?: (sectionId: string | null) => void;
  onNavigate?: (href: string) => void;
  onInsert?: (sectionId: string, after: boolean) => void;
};

export function usePreviewBridge(
  frame: React.RefObject<HTMLIFrameElement | null>,
  origin: string | null,
  options: BridgeOptions = {},
) {
  const [sections, setSections] = useState<PreviewSection[]>([]);
  const [ready, setReady] = useState(false);
  const [lastSeen, setLastSeen] = useState<number | null>(null);
  const [alive, setAlive] = useState(false);

  const handlers = useRef(options);
  useEffect(() => {
    handlers.current = options;
  });

  const send = useCallback(
    (
      message:
        | { type: "refresh" }
        | { type: "highlight"; sectionId: string | null; blockId?: string | null; label?: string }
        | { type: "hover"; sectionId: string | null }
        | { type: "reorder"; sectionIds: string[]; activeId?: string }
        | { type: "tokens"; tokens: Record<string, unknown> }
        | {
            type: "reorderBlocks";
            sectionId: string;
            blockIds: string[];
            activeId?: string;
          }
        | { type: "visibility"; sectionId: string; visible: boolean }
        | { type: "focus"; sectionId: string; blockId?: string | null },
    ) => {
      if (!origin) return;
      frame.current?.contentWindow?.postMessage(
        { source: EDITOR_SOURCE, ...message },
        origin,
      );
    },
    [frame, origin],
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!origin || event.origin !== origin) return;
      if (!isPreviewMessage(event.data)) return;

      const message = event.data;

      setLastSeen(Date.now());
      setAlive(true);

      if (message.type === "alive") return;

      if (message.type === "ready") {
        setSections(message.sections);
        setReady(true);
        return;
      }
      if (message.type === "select") {
        handlers.current.onSelect?.(message.sectionId, message.blockId);
        return;
      }
      if (message.type === "hover") {
        handlers.current.onHover?.(message.sectionId);
        return;
      }
      if (message.type === "navigate") {
        handlers.current.onNavigate?.(message.href);
        return;
      }
      if (message.type === "insert") {
        handlers.current.onInsert?.(message.sectionId, message.after === true);
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [origin]);

  useEffect(() => {
    if (lastSeen === null) return;

    const timer = setTimeout(() => setAlive(false), ALIVE_TTL_MS);
    return () => clearTimeout(timer);
  }, [lastSeen]);

  return {
    sections,
    ready,
    alive,
    refresh: useCallback(() => send({ type: "refresh" }), [send]),
    focus: useCallback(
      (sectionId: string, blockId?: string | null) => send({ type: "focus", sectionId, blockId }),
      [send],
    ),
    highlight: useCallback(
      (sectionId: string | null, blockId?: string | null, label?: string) =>
        send({ type: "highlight", sectionId, blockId, label }),
      [send],
    ),
    hover: useCallback(
      (sectionId: string | null) => send({ type: "hover", sectionId }),
      [send],
    ),
    reorder: useCallback(
      (sectionIds: string[], activeId?: string) =>
        send({ type: "reorder", sectionIds, activeId }),
      [send],
    ),
    tokens: useCallback(
      (tokens: Record<string, unknown>) => send({ type: "tokens", tokens }),
      [send],
    ),
    reorderBlocks: useCallback(
      (sectionId: string, blockIds: string[], activeId?: string) =>
        send({ type: "reorderBlocks", sectionId, blockIds, activeId }),
      [send],
    ),
    setVisibility: useCallback(
      (sectionId: string, visible: boolean) =>
        send({ type: "visibility", sectionId, visible }),
      [send],
    ),
    reset: useCallback(() => {
      setReady(false);
      setAlive(false);
      setLastSeen(null);
      setSections([]);
    }, []),
  };
}
