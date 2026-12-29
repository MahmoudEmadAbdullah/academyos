"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  IconArrowsDiagonal,
  IconArrowsDiagonalMinimize2,
  IconArrowUp,
  IconCheck,
  IconCircleDashed,
  IconExternalLink,
  IconHistory,
  IconMapPin,
  IconMessagePlus,
  IconPlayerStopFilled,
  IconRefresh,
  IconX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { AssistantAvatar } from "./assistant-avatar";
import { type AssistantSection, resolveAssistantSection } from "./assistant-context";
import { AssistantContent } from "./assistant-formats";
import { ASSISTANT, ASSISTANT_EXPANDED_RATIO } from "./assistant.constant";
import { AssistantHistory } from "./assistant-history";
import { AtlasCreditsBar } from "./atlas-credits-bar";
import { clampWidth, useAssistant, type AssistantDraft, type AssistantMessage, type AssistantStep } from "./assistant.provider";

export function AssistantPanel() {
  const t = useTranslations("assistant");
  const locale = useLocale();
  const { open, setOpen, expanded, setExpanded, width, setWidth, messages, thinking, stopping, canStop, send, stop, reset, draft } = useAssistant();

  const nav = useTranslations("nav");
  const pathname = usePathname();
  const { subdomain } = usePlatform();
  const section = resolveAssistantSection(pathname, subdomain);
  const page = nav(section.nav);

  const name = locale === "ar" ? ASSISTANT.name.ar : ASSISTANT.name.en;
  const rtl = locale === "ar";

  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const [viewport, setViewport] = useState(0);
  const [history, setHistory] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const measure = () => setViewport(window.innerWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  if (!open) return null;

  const current = dragWidth ?? (expanded && viewport ? Math.round(viewport * ASSISTANT_EXPANDED_RATIO) : width);

  const startDrag = (event: React.PointerEvent) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = current;
    let latest = startWidth;

    const move = (e: PointerEvent) => {
      const delta = e.clientX - startX;
      latest = clampWidth(startWidth + (rtl ? delta : -delta));
      setDragWidth(latest);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
      setDragWidth(null);
      setExpanded(false);
      setWidth(latest);
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onHandleKey = (event: React.KeyboardEvent) => {
    const grow = rtl ? "ArrowRight" : "ArrowLeft";
    const shrink = rtl ? "ArrowLeft" : "ArrowRight";
    if (event.key !== grow && event.key !== shrink) return;
    event.preventDefault();
    setExpanded(false);
    setWidth(current + (event.key === grow ? 32 : -32));
  };

  return (
    <aside
      aria-label={name}
      style={{ "--assistant-width": `${current}px` } as React.CSSProperties}
      className={cn(
        "atlas-panel fixed top-(--header-height) bottom-0 z-30 isolate flex min-h-0 flex-col bg-background text-foreground motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200",
        "inset-x-0",
        "md:inset-x-auto md:end-0 md:w-(--assistant-width)",
        dragWidth === null && "md:transition-[width] md:duration-200",
      )}
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t("resize")}
        aria-valuenow={current}
        tabIndex={0}
        onPointerDown={startDrag}
        onKeyDown={onHandleKey}
        className="group absolute inset-y-0 -start-1.5 z-10 hidden w-3 cursor-col-resize outline-none md:block"
      >
        <span className="absolute inset-y-0 start-1/2 w-0.5 -translate-x-1/2 bg-transparent transition-colors group-hover:bg-primary/40 group-focus-visible:bg-primary" />
      </div>

      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b bg-sidebar px-3 ps-4">
        <AssistantAvatar size="sm" live />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {thinking ? (
              <>
                <Spinner className="size-2.5" />
                {t("steps.thinking")}
              </>
            ) : (
              <>
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                {t("ready")}
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-0.5">
          <PanelButton
            label={t("history.title")}
            onClick={() => setHistory(!history)}
            aria-pressed={history}
            className={history ? "bg-accent text-accent-foreground" : undefined}
          >
            <IconHistory />
          </PanelButton>
          <PanelButton
            label={t("newChat")}
            onClick={() => {
              reset();
              setHistory(false);
            }}
            disabled={!messages.length && !history}
          >
            <IconMessagePlus />
          </PanelButton>
          <PanelButton
            label={expanded ? t("collapse") : t("expand")}
            onClick={() => setExpanded(!expanded)}
            className="hidden md:grid"
          >
            {expanded ? <IconArrowsDiagonalMinimize2 /> : <IconArrowsDiagonal />}
          </PanelButton>
          <PanelButton label={t("close")} onClick={() => setOpen(false)}>
            <IconX />
          </PanelButton>
        </div>
      </header>

      <AtlasCreditsBar />

      {history ? (
        <AssistantHistory onClose={() => setHistory(false)} />
      ) : (
        <>
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-6">
          <p className="sticky top-0 z-10 -mx-4 mb-4 flex items-center gap-1.5 bg-background/90 px-4 pb-2 text-xs text-muted-foreground backdrop-blur-sm">
            <IconMapPin className="size-3.5 shrink-0 text-icon" aria-hidden="true" />
            <span className="truncate">{t("context.here", { page })}</span>
          </p>

          {messages.length === 0 ? (
            <Welcome name={name} section={section} page={page} onPick={send} />
          ) : (
            <ol className="space-y-5">
              {messages.map((message, index) =>
                message.role === "user" ? (
                  <li key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-ee-md bg-primary px-3.5 py-2 text-sm leading-relaxed text-primary-foreground shadow-xs" dir="auto">
                      {message.text}
                    </p>
                  </li>
                ) : (
                  <Reply
                    key={message.id}
                    message={message}
                    confirmable={!thinking && !message.restored && index === messages.length - 1}
                    streaming={thinking && index === messages.length - 1}
                    onConfirm={send}
                    onCancel={() => send(t("confirm.cancelMessage"))}
                    onRetry={
                      !thinking && index === messages.length - 1 && messages[index - 1]?.role === "user"
                        ? () => send(messages[index - 1].text)
                        : undefined
                    }
                  />
                ),
              )}
            </ol>
          )}
        </div>

          <Composer name={name} running={thinking} canStop={canStop} stopping={stopping} draft={draft} onSend={send} onStop={stop} />
        </>
      )}
    </aside>
  );
}

const isEmpty = (message: AssistantMessage | undefined) =>
  !message || (message.role === "assistant" && !message.text && !message.steps?.length);

function Reply({
  message,
  confirmable,
  streaming,
  onConfirm,
  onCancel,
  onRetry,
}: {
  message: AssistantMessage;
  confirmable: boolean;
  streaming: boolean;
  onConfirm: (text: string) => void;
  onCancel: () => void;
  onRetry?: () => void;
}) {
  const t = useTranslations("assistant");

  if (streaming && !message.text && !message.failed) {
    return (
      <li className="flex items-start gap-2.5" aria-live="polite">
        <AssistantAvatar size="sm" live />
        <ThinkingSteps steps={message.steps ?? []} />
      </li>
    );
  }
  const failure = message.failed
    ? message.errorCode && t.has(`errors.${message.errorCode}`)
      ? t(`errors.${message.errorCode}`)
      : message.errorMessage || t("errors.generic")
    : null;
  const note = !failure && message.status ? t(`replyStatus.${message.status}`) : null;
  if (isEmpty(message) && !failure && !note) return null;

  return (
    <li className="flex items-start gap-2.5">
      <AssistantAvatar size="sm" />
      <div className="min-w-0 flex-1 space-y-2">
        {!!message.steps?.length && (
          <ul className="flex flex-wrap gap-1.5 pt-0.5">
            {message.steps.map((step) => (
              <StepChip key={step.id} step={step} />
            ))}
          </ul>
        )}
        {message.text && <AssistantContent text={message.text} confirmable={confirmable} onConfirm={onConfirm} onCancel={onCancel} />}
        {failure && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{failure}</p>}
        {(failure || note) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {note && <span>{note}</span>}
            {onRetry && (
              <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                <IconRefresh className="size-3.5" />
                {t("retry")}
              </button>
            )}
          </div>
        )}
        {!!message.credits && <p className="text-[11px] text-muted-foreground tabular-nums">{t("credits.spent", { credits: message.credits })}</p>}
      </div>
    </li>
  );
}

function useStepLabel() {
  const t = useTranslations("assistant");
  return (step: AssistantStep) =>
    step.kind === "action"
      ? (step.label ?? (t.has(`actions.${step.name}`) ? t(`actions.${step.name}`) : step.name))
      : t.has(`tools.${step.name}`)
        ? t(`tools.${step.name}`)
        : t("tools.fallback");
}

function ThinkingSteps({ steps }: { steps: AssistantStep[] }) {
  const t = useTranslations("assistant");
  const labelOf = useStepLabel();
  const running = steps.some((step) => step.ok === undefined);

  return (
    <ul className="min-w-0 flex-1 space-y-1.5 pt-1 text-[13px]">
      {steps.length === 0 && <StepLine state="now" label={t("steps.thinking")} />}
      {steps.map((step) => (
        <StepLine key={step.id} state={step.ok === undefined ? "now" : step.ok ? "done" : "failed"} label={labelOf(step)} />
      ))}
      <StepLine state={steps.length > 0 && !running ? "now" : "wait"} label={t("steps.writing")} />
    </ul>
  );
}

function StepLine({ state, label }: { state: "done" | "now" | "wait" | "failed"; label: string }) {
  return (
    <li
      className={cn(
        "flex items-center gap-2",
        state === "now" && "font-medium text-foreground",
        state === "done" && "text-muted-foreground",
        state === "wait" && "text-muted-foreground/60",
        state === "failed" && "text-destructive",
      )}
    >
      <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-3.5">
        {state === "now" ? (
          <Spinner className="size-3.5" />
        ) : state === "done" ? (
          <IconCheck className="text-success" />
        ) : state === "failed" ? (
          <IconX />
        ) : (
          <IconCircleDashed />
        )}
      </span>
      <span className="truncate">{label}</span>
    </li>
  );
}

function StepChip({ step }: { step: AssistantStep }) {
  const label = useStepLabel()(step);

  return (
    <li
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px]",
        step.ok === false ? "border-destructive/30 text-destructive" : "text-muted-foreground",
      )}
    >
      {step.ok === undefined ? (
        <Spinner className="size-3" />
      ) : step.kind === "action" ? (
        <IconExternalLink className="size-3" />
      ) : step.ok ? (
        <IconCheck className="size-3 text-success" />
      ) : (
        <IconX className="size-3" />
      )}
      {label}
    </li>
  );
}

function Welcome({
  name,
  section,
  page,
  onPick,
}: {
  name: string;
  section: AssistantSection;
  page: string;
  onPick: (text: string) => void;
}) {
  const t = useTranslations("assistant");
  const suggestions = t.raw(`context.suggest.${section.key}`) as string[];
  const Icon = section.icon;

  return (
    <div className="flex flex-col items-center gap-3 pt-6 text-center">
      <div className="relative isolate">
        <span aria-hidden="true" className="atlas-halo absolute -inset-10 -z-10" />
        <AssistantAvatar size="lg" live />
      </div>
      <div className="space-y-1.5">
        <p className="text-lg font-semibold tracking-tight">{t("hello", { name })}</p>
        <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
          {section.specific ? t("context.hint", { page }) : t("intro")}
        </p>
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-2 pt-4">
        {suggestions.map((suggestion, index) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onPick(suggestion)}
            className={cn(
              "group/tip flex min-h-22 flex-col items-start gap-2 rounded-lg border bg-card p-3 text-start text-[13px] leading-relaxed shadow-xs outline-none transition-[border-color,box-shadow,background-color] hover:border-primary/35 hover:shadow-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              suggestions.length % 2 === 1 && index === suggestions.length - 1 && "col-span-2 min-h-0 flex-row items-center",
            )}
          >
            <Icon className="size-6 shrink-0 text-icon transition-colors group-hover/tip:text-primary" aria-hidden="true" />
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}

function Composer({
  name,
  running,
  canStop,
  stopping,
  draft,
  onSend,
  onStop,
}: {
  name: string;
  running: boolean;
  canStop: boolean;
  stopping: boolean;
  draft: AssistantDraft | null;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const t = useTranslations("assistant");
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const disabled = running;

  const [seenDraft, setSeenDraft] = useState(draft);
  if (draft !== seenDraft) {
    setSeenDraft(draft);
    if (draft && !text) setText(draft.text);
  }

  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 5 * 24 + 16)}px`;
  };

  const submit = () => {
    if (!text.trim() || disabled) return;
    onSend(text);
    setText("");
    requestAnimationFrame(resize);
  };

  return (
    <form
      className="shrink-0 border-t bg-sidebar px-3 pt-3 pb-2"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2 rounded-lg border border-input bg-background p-1.5 ps-3 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
        <textarea
          ref={ref}
          value={text}
          rows={1}
          onChange={(event) => {
            setText(event.target.value);
            resize();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={t("placeholder", { name })}
          aria-label={t("placeholder", { name })}
          className="max-h-[136px] min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm leading-6 outline-none placeholder:text-muted-foreground"
        />
        {running && canStop ? (
          <button
            type="button"
            onClick={onStop}
            disabled={stopping}
            aria-label={stopping ? t("stopping") : t("stop")}
            title={stopping ? t("stopping") : t("stop")}
            className="grid size-8 shrink-0 place-items-center rounded-md bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {stopping ? <Spinner className="size-4" /> : <IconPlayerStopFilled className="size-3.5" />}
          </button>
        ) : (
          <button
            type="submit"
            disabled={!text.trim() || disabled}
            aria-label={t("send")}
            className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground transition-[opacity,background-color] hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground"
          >
            <IconArrowUp className="size-4" />
          </button>
        )}
      </div>
      <p className="mt-1.5 hidden px-1 text-[11px] text-muted-foreground md:block">{t("hint")}</p>
    </form>
  );
}

function PanelButton({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "grid size-8 place-items-center rounded-md text-icon outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40 [&_svg]:size-[18px]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
