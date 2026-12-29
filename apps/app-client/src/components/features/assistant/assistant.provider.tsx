"use client";

import { Suspense, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { ApiError, authedStream } from "@/lib/apis/graphql-client";
import { ASSISTANT_RUNS_URL_PATH, ASSISTANT_STREAM_URL_PATH } from "@/lib/constants/api.constant";
import { platformHref } from "@/lib/utils/platform-path";

import { ASSISTANT_DEFAULT_WIDTH, ASSISTANT_MAX_WIDTH, ASSISTANT_MIN_WIDTH } from "./assistant.constant";
import { type AtlasLine, CONFIRM_FRESH_MS, RESUME_BACKOFF_MS, RETRY_AFTER_MS, RETRY_MAX, readLines, rememberConversation, rememberedConversation } from "./atlas-stream";
import {
  type ActiveAssistantRun,
  type StoredAssistantMessage,
  conversationsKey,
  useLoadConversationMessages,
  useStopAssistantRun,
} from "./use-assistant-history";
import { BILLING_CODES, BILLING_ERROR_EVENT } from "@/lib/apis/graphql-client";

export type AssistantStep = {
  id: string;
  kind: "tool" | "action";
  name: string;
  label?: string;
  ok?: boolean;
};

export type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  steps?: AssistantStep[];
  errorCode?: string;
  errorMessage?: string;
  failed?: boolean;
  status?: "stopped" | "interrupted";
  credits?: number;
  restored?: boolean;
};

type AssistantContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  width: number;
  setWidth: (width: number) => void;
  messages: AssistantMessage[];
  thinking: boolean;
  stopping: boolean;
  canStop: boolean;
  send: (text: string) => void;
  stop: () => void;
  reset: () => void;
  draft: AssistantDraft | null;
  conversationId: string | null;
  openConversation: (id: string) => Promise<void>;
};

export type AssistantDraft = { text: string; at: number };

type LiveRun = { runId: string | null; replyId: string; lastSeq: number; attempt: number };

const AssistantContext = createContext<AssistantContextValue | null>(null);

const STORAGE_KEY = "academyos:assistant";

export const clampWidth = (width: number) =>
  Math.round(Math.min(ASSISTANT_MAX_WIDTH, Math.max(ASSISTANT_MIN_WIDTH, width)));

type Prefs = { open?: boolean; width?: number };

const listeners = new Set<() => void>();

const readPrefs = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const writePrefs = (patch: Prefs) => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Prefs;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, ...patch }));
  } catch {
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const parsePrefs = (raw: string | null): Prefs => {
  try {
    return (JSON.parse(raw ?? "null") as Prefs | null) ?? {};
  } catch {
    return {};
  }
};

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readPrefs, () => null);
  const prefs = useMemo(() => parsePrefs(raw), [raw]);

  const open = Boolean(prefs.open);
  const width = prefs.width ? clampWidth(prefs.width) : ASSISTANT_DEFAULT_WIDTH;

  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [draft, setDraft] = useState<AssistantDraft | null>(null);

  const setOpen = useCallback((next: boolean) => writePrefs({ open: next }), []);
  const setWidth = useCallback((next: number) => writePrefs({ width: clampWidth(next) }), []);

  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  const conversationId = useRef<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const loadConversation = useLoadConversationMessages();
  const stopRun = useStopAssistantRun();
  const page = useRef(pathname);
  useEffect(() => {
    page.current = pathname;
  }, [pathname]);

  const run = useRef<LiveRun | null>(null);
  const [liveRunId, setLiveRunId] = useState<string | null>(null);
  const stream = useRef<AbortController | null>(null);
  const reloadRef = useRef<(id: string) => Promise<void>>(async () => undefined);
  const retryTimer = useRef<number | null>(null);
  const generation = useRef(0);

  const detach = useCallback(() => {
    generation.current += 1;
    stream.current?.abort();
    stream.current = null;
    if (retryTimer.current) window.clearTimeout(retryTimer.current);
    retryTimer.current = null;
    run.current = null;
    setLiveRunId(null);
    setThinking(false);
    setStopping(false);
  }, []);

  useEffect(() => detach, [detach]);

  const adoptConversation = useCallback(
    (id: string | null) => {
      conversationId.current = id;
      setActiveConversation(id);
      rememberConversation(subdomain, id);
    },
    [subdomain],
  );

  const runClientAction = useCallback(
    (name: string, args: Record<string, unknown>) => {
      if (name === "refresh") {
        void queryClient.invalidateQueries();
        router.refresh();
        return;
      }
      if (name !== "navigate") return;

      const to = typeof args.to === "string" ? args.to.trim() : "";
      const base = platformHref(subdomain);
      const inside = to === base || to.startsWith(`${base}/`) || to.startsWith(`${base}?`);
      if (!inside || to.includes("//") || to.includes("..")) return;

      void queryClient.invalidateQueries();
      if (to !== page.current) router.push(to);
    },
    [queryClient, router, subdomain],
  );

  const patchReply = useCallback((replyId: string, change: (message: AssistantMessage) => AssistantMessage) => {
    setMessages((current) => current.map((message) => (message.id === replyId ? change(message) : message)));
  }, []);

  const handle = useCallback(
    (line: AtlasLine, replyId: string) => {
      const { event, data } = line;
      const patch = (change: (message: AssistantMessage) => AssistantMessage) => patchReply(replyId, change);
      switch (event) {
        case "session_started":
          if (typeof data.conversationId === "string") adoptConversation(data.conversationId);
          break;
        case "token":
          if (typeof data.content === "string") {
            const content = data.content;
            patch((message) => ({ ...message, text: message.text + content }));
          }
          break;
        case "tool_call":
          patch((message) => ({
            ...message,
            steps: [...(message.steps ?? []), { id: crypto.randomUUID(), kind: "tool", name: String(data.name) }],
          }));
          break;
        case "tool_result":
          patch((message) => {
            const steps = [...(message.steps ?? [])];
            const index = steps.findIndex((step) => step.kind === "tool" && step.name === data.name && step.ok === undefined);
            if (index >= 0) steps[index] = { ...steps[index], ok: data.ok === true };
            return { ...message, steps };
          });
          break;
        case "client_action": {
          const name = String(data.name);
          patch((message) => ({
            ...message,
            steps: [
              ...(message.steps ?? []),
              { id: String(data.id ?? crypto.randomUUID()), kind: "action", name, label: typeof data.label === "string" ? data.label : undefined, ok: true },
            ],
          }));
          if (!line.replay) runClientAction(name, (data.args ?? {}) as Record<string, unknown>);
          break;
        }
        case "credits":
          if (typeof data.charged === "number") {
            const charged = data.charged;
            patch((message) => ({ ...message, credits: charged }));
          }
          void queryClient.invalidateQueries({ queryKey: ["billing"] });
          break;
        case "done":
          if (data.stopped === true) patch((message) => ({ ...message, status: "stopped" }));
          break;
        case "error":
          patch((message) => ({
            ...message,
            failed: true,
            errorCode: typeof data.code === "string" ? data.code : undefined,
            errorMessage: typeof data.message === "string" ? data.message : undefined,
          }));
          if (typeof data.code === "string" && BILLING_CODES.has(data.code) && !line.replay) {
            window.dispatchEvent(
              new CustomEvent(BILLING_ERROR_EVENT, {
                detail: { code: data.code, message: String(data.message ?? ""), details: data.details ?? {} },
              }),
            );
          }
          break;
      }
    },
    [adoptConversation, patchReply, queryClient, runClientAction],
  );

  const finish = useCallback(
    (gen: number) => {
      if (gen !== generation.current) return;
      const replyId = run.current?.replyId;
      run.current = null;
      setLiveRunId(null);
      stream.current = null;
      setThinking(false);
      setStopping(false);
      if (replyId) {
        patchReply(replyId, (message) => ({
          ...message,
          steps: message.steps?.map((step) => (step.ok === undefined ? { ...step, ok: false } : step)),
        }));
      }
      void queryClient.invalidateQueries({ queryKey: conversationsKey(subdomain) });
    },
    [patchReply, queryClient, subdomain],
  );

  const consume = useCallback(
    async (response: Response, gen: number): Promise<"ended" | "cut" | "detached"> => {
      if (!response.body) return "cut";
      try {
        for await (const line of readLines(response.body)) {
          const current = run.current;
          if (gen !== generation.current || !current) return "detached";
          if (line.event === "ping") continue;
          if (typeof line.seq === "number") {
            if (line.seq <= current.lastSeq) continue;
            current.lastSeq = line.seq;
          }
          current.attempt = 0;
          if (line.event === "run_started") {
            if (typeof line.data.runId === "string") {
              current.runId = line.data.runId;
              setLiveRunId(line.data.runId);
            }
            if (typeof line.data.conversationId === "string") adoptConversation(line.data.conversationId);
            continue;
          }
          handle(line, current.replyId);
          if (line.event === "done" || line.event === "error") return "ended";
        }
      } catch {
        if (gen !== generation.current) return "detached";
      }
      return "cut";
    },
    [adoptConversation, handle],
  );

  const resume = useCallback(
    async (gen: number): Promise<void> => {
      const current = run.current;
      if (gen !== generation.current || !current?.runId || stream.current) return;
      if (retryTimer.current) window.clearTimeout(retryTimer.current);
      retryTimer.current = null;

      const abort = new AbortController();
      stream.current = abort;
      const after = current.lastSeq ? `?after=${current.lastSeq}` : "";
      let outcome: "ended" | "cut" | "detached";
      try {
        const response = await authedStream(`${ASSISTANT_RUNS_URL_PATH}/${encodeURIComponent(current.runId)}/stream${after}`, null, {
          method: "GET",
          signal: abort.signal,
        });
        outcome = await consume(response, gen);
      } catch (error) {
        if (gen !== generation.current || abort.signal.aborted) return;
        stream.current = null;
        if (error instanceof ApiError && error.status === 404) {
          const id = conversationId.current;
          finish(gen);
          if (id) void reloadRef.current(id);
          return;
        }
        outcome = "cut";
      }
      if (gen !== generation.current) return;
      stream.current = null;
      if (outcome === "ended") return finish(gen);
      if (outcome === "detached") return;
      const attempt = current.attempt++;
      retryTimer.current = window.setTimeout(() => void resume(gen), RESUME_BACKOFF_MS[Math.min(attempt, RESUME_BACKOFF_MS.length - 1)]);
    },
    [consume, finish],
  );

  const show = useCallback(
    (stored: { messages: StoredAssistantMessage[]; activeRun: ActiveAssistantRun | null }) => {
      const gen = generation.current;
      const last = stored.messages.at(-1);
      const mapped = stored.messages.map((message) => fromStored(message, message === last));
      if (!stored.activeRun) {
        setMessages(mapped);
        return;
      }
      const replyId = crypto.randomUUID();
      setMessages([...mapped, { id: replyId, role: "assistant", text: "", steps: [] }]);
      run.current = { runId: stored.activeRun.runId, replyId, lastSeq: 0, attempt: 0 };
      setLiveRunId(stored.activeRun.runId);
      setThinking(true);
      void resume(gen);
    },
    [resume],
  );

  const reload = useCallback(
    async (id: string) => {
      const stored = await loadConversation(id).catch(() => null);
      if (!stored || conversationId.current !== id) return;
      show(stored);
    },
    [loadConversation, show],
  );
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  const openConversation = useCallback(
    async (id: string) => {
      const stored = await loadConversation(id);
      detach();
      adoptConversation(id);
      show(stored);
    },
    [adoptConversation, detach, loadConversation, show],
  );

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || run.current) return;

      const gen = generation.current;
      const questionId = crypto.randomUUID();
      const replyId = crypto.randomUUID();
      setMessages((current) => [
        ...current,
        { id: questionId, role: "user", text },
        { id: replyId, role: "assistant", text: "", steps: [] },
      ]);
      setThinking(true);
      run.current = { runId: null, replyId, lastSeq: 0, attempt: 0 };
      const key = crypto.randomUUID();

      const post = async (tries: number): Promise<void> => {
        if (gen !== generation.current) return;
        const abort = new AbortController();
        stream.current = abort;
        let response: Response;
        try {
          response = await authedStream(
            ASSISTANT_STREAM_URL_PATH,
            {
              message: text,
              ...(conversationId.current ? { conversationId: conversationId.current } : {}),
              context: { path: page.current, title: document.title.slice(0, 200) },
            },
            { signal: abort.signal, headers: { "Idempotency-Key": key } },
          );
        } catch (error) {
          stream.current = null;
          if (gen !== generation.current || abort.signal.aborted) return;
          const code = error instanceof ApiError ? error.code : undefined;
          if (code === "ATLAS_RUN_BUSY" && conversationId.current) {
            run.current = null;
            setMessages((current) => current.filter((message) => message.id !== questionId && message.id !== replyId));
            setDraft({ text, at: Date.now() });
            setThinking(false);
            return void reload(conversationId.current);
          }
          const transient = code === "ATLAS_RUN_OVERLOADED" || code === "ATLAS_SHUTTING_DOWN" || code === "NETWORK_ERROR";
          if (transient && tries < RETRY_MAX) {
            retryTimer.current = window.setTimeout(() => void post(tries + 1), RETRY_AFTER_MS);
            return;
          }
          patchReply(replyId, (message) => ({
            ...message,
            failed: true,
            errorCode: code,
            errorMessage: error instanceof Error ? error.message : undefined,
          }));
          return finish(gen);
        }

        const outcome = await consume(response, gen);
        if (gen !== generation.current) return;
        stream.current = null;
        if (outcome === "ended" || outcome === "detached") return outcome === "ended" ? finish(gen) : undefined;
        if (run.current?.runId) return void resume(gen);
        patchReply(replyId, (message) => ({ ...message, failed: true, errorCode: "NETWORK_ERROR" }));
        finish(gen);
      };
      void post(0);
    },
    [consume, finish, patchReply, reload, resume],
  );

  const stop = useCallback(async () => {
    const runId = run.current?.runId;
    if (!runId) return;
    setStopping(true);
    try {
      await stopRun(runId);
    } catch (error) {
      setStopping(false);
      if (error instanceof ApiError && error.status === 404 && conversationId.current) {
        finish(generation.current);
        void reload(conversationId.current);
      }
    }
  }, [finish, reload, stopRun]);

  const reset = useCallback(() => {
    detach();
    adoptConversation(null);
    setMessages([]);
  }, [adoptConversation, detach]);

  useEffect(() => {
    const wake = () => {
      if (document.visibilityState !== "visible" || !run.current?.runId || stream.current) return;
      run.current.attempt = 0;
      void resume(generation.current);
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, [resume]);

  const restored = useRef(false);
  useEffect(() => {
    if (!open || restored.current || conversationId.current) return;
    restored.current = true;
    const id = rememberedConversation(subdomain);
    if (id) void openConversation(id).catch(() => rememberConversation(subdomain, null));
  }, [open, openConversation, subdomain]);

  const openFromLink = useCallback(
    (id: string) => {
      restored.current = true;
      setOpen(true);
      void openConversation(id).catch(() => undefined);
    },
    [openConversation, setOpen],
  );

  const value = useMemo<AssistantContextValue>(
    () => ({
      open,
      setOpen,
      toggle: () => setOpen(!open),
      expanded,
      setExpanded,
      width,
      setWidth,
      messages,
      thinking,
      stopping,
      canStop: thinking && Boolean(liveRunId),
      send,
      stop,
      reset,
      draft,
      conversationId: activeConversation,
      openConversation,
    }),
    [open, setOpen, expanded, width, setWidth, messages, thinking, stopping, liveRunId, send, stop, reset, draft, activeConversation, openConversation],
  );

  return (
    <AssistantContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <AtlasLinkWatcher onOpen={openFromLink} />
      </Suspense>
    </AssistantContext.Provider>
  );
}

function AtlasLinkWatcher({ onOpen }: { onOpen: (id: string) => void }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const id = params.get("atlas");
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!id || !/^[a-f0-9]{24}$/.test(id) || handled.current === id) return;
    handled.current = id;
    onOpen(id);
    const rest = new URLSearchParams(params.toString());
    rest.delete("atlas");
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [id, onOpen, params, pathname, router]);
  return null;
}

function fromStored(message: StoredAssistantMessage, last: boolean): AssistantMessage {
  const fresh = last && message.role === "assistant" && message.status === "complete" && Date.now() - new Date(message.createdAt).getTime() < CONFIRM_FRESH_MS;
  return {
    id: message._id,
    role: message.role,
    text: message.content,
    restored: !fresh,
    ...(message.role === "assistant" && message.status === "stopped" ? { status: "stopped" as const } : {}),
    ...(message.role === "assistant" && message.status === "failed" ? { status: "interrupted" as const } : {}),
  };
}

export function useOptionalAssistant() {
  return useContext(AssistantContext);
}

export function useAssistant() {
  const context = useContext(AssistantContext);
  if (!context) throw new Error("useAssistant لازم يتنادى جوّه AssistantProvider");
  return context;
}
