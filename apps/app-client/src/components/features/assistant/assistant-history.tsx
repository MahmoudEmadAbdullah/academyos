"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconMessage, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { useAssistant } from "./assistant.provider";
import {
  useAssistantConversations,
  useDeleteAssistantConversation,
  type AssistantConversation,
} from "./use-assistant-history";

const DAY_MS = 24 * 60 * 60 * 1000;

function bucketOf(date: string, now: number): "today" | "yesterday" | "week" | "older" {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const time = new Date(date).getTime();
  if (time >= start.getTime()) return "today";
  if (time >= start.getTime() - DAY_MS) return "yesterday";
  if (time >= start.getTime() - 7 * DAY_MS) return "week";
  return "older";
}

const BUCKETS = ["today", "yesterday", "week", "older"] as const;

export function AssistantHistory({ onClose }: { onClose: () => void }) {
  const t = useTranslations("assistant.history");
  const format = useFormatter();
  const confirm = useConfirm();
  const { conversationId, openConversation, reset } = useAssistant();

  const conversations = useAssistantConversations(true);
  const remove = useDeleteAssistantConversation();
  const [opening, setOpening] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [now] = useState(() => Date.now());

  const open = async (id: string) => {
    if (opening) return;
    setOpening(id);
    setFailed(false);
    try {
      await openConversation(id);
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setOpening(null);
    }
  };

  const onDelete = async (conversation: AssistantConversation) => {
    const ok = await confirm({
      title: t("deleteTitle"),
      description: t("deleteConfirm", { title: conversation.title || t("untitled") }),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(conversation._id);
    if (conversation._id === conversationId) reset();
  };

  if (conversations.isPending) {
    return (
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        {[0, 1, 2, 3, 4].map((key) => (
          <Skeleton key={key} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  }

  if (conversations.isError) {
    return <p className="flex-1 p-6 text-center text-sm text-destructive">{t("loadError")}</p>;
  }

  const items = conversations.data ?? [];
  if (!items.length) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconMessage} size="lg" />
        <div className="space-y-1">
          <p className="font-medium">{t("empty")}</p>
          <p className="max-w-sm px-6 text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
      {failed && <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{t("openError")}</p>}

      {BUCKETS.map((bucket) => {
        const group = items.filter((item) => bucketOf(item.lastMessageAt, now) === bucket);
        if (!group.length) return null;

        return (
          <section key={bucket} className="mb-4 last:mb-0">
            <h3 className="px-2 pb-1.5 text-[11px] font-medium text-muted-foreground">{t(`buckets.${bucket}`)}</h3>
            <ul className="space-y-0.5">
              {group.map((conversation) => {
                const active = conversation._id === conversationId;
                return (
                  <li key={conversation._id} className="group/row relative">
                    <button
                      type="button"
                      onClick={() => open(conversation._id)}
                      disabled={opening !== null}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md px-2.5 py-2 pe-10 text-start outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait",
                        active && "bg-accent hover:bg-accent",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center",
                          active ? "text-accent-foreground" : "text-icon",
                        )}
                      >
                        {opening === conversation._id ? <Spinner className="size-4" /> : <IconMessage className="size-4" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm", active && "font-medium text-accent-foreground")} dir="auto">
                          {conversation.title || t("untitled")}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {bucket === "today" || bucket === "yesterday"
                            ? format.dateTime(new Date(conversation.lastMessageAt), { hour: "numeric", minute: "2-digit" })
                            : format.dateTime(new Date(conversation.lastMessageAt), { day: "numeric", month: "long" })}
                          {" · "}
                          {t("messages", { count: conversation.messageCount })}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(conversation)}
                      aria-label={t("deleteLabel", { title: conversation.title || t("untitled") })}
                      className="absolute end-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground opacity-0 outline-none transition hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 group-hover/row:opacity-100"
                    >
                      <IconTrash className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
