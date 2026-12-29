"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { IconX } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { type AppNotification, type NotificationScope, useMarkNotificationsRead } from "@/hooks/platforms/use-notifications";
import { authedStream, invalidateTokenCache } from "@/lib/apis/graphql-client";
import { NOTIFICATIONS_STREAM_URL_PATH } from "@/lib/constants/api.constant";
import { notificationHref } from "@/lib/utils/platform-path";
import { playNotificationSound, unlockNotificationSound } from "@/lib/utils/notification-sound";
import { readSse } from "@/lib/utils/sse";

import { notificationIcon } from "./notification-icons";

type StreamMessage =
  | { event: "hello" | "resync" }
  | { event: "notification"; data: AppNotification & { platform: string | null } }
  | { event: "read"; data: { platform: string | null; ids: string[] | null } };

const LOCK = "academyos:notifications-stream";
const CHANNEL = "academyos:notifications";
const TOAST_MS = 8_000;

const backoff = (attempt: number) => Math.min(30_000, 1_000 * 2 ** attempt) * (0.8 + Math.random() * 0.4);

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });

export function NotificationStream({ platform = null }: { platform?: { _id: string; subdomain: string } | null }) {
  const platformId = platform?._id ?? null;
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<AppNotification | null>(null);
  const handleRef = useRef<(message: StreamMessage) => void>(() => undefined);

  useEffect(() => {
    handleRef.current = (message) => {
      const refresh = () => void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      if (!("data" in message)) return refresh();
      if (message.data.platform !== null && message.data.platform !== platformId) return;
      refresh();
      if (message.event === "notification" && message.data.urgency === "high" && document.visibilityState === "visible") {
        setToast(message.data);
      }
    };
  }, [platformId, queryClient]);

  useEffect(() => {
    const relock = unlockNotificationSound();
    const abort = new AbortController();
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
    channel?.addEventListener("message", (event: MessageEvent<StreamMessage>) => handleRef.current(event.data));

    const deliver = (message: StreamMessage) => {
      handleRef.current(message);
      channel?.postMessage(message);
    };

    const lead = async () => {
      let lastEventId: string | null = null;
      let attempt = 0;
      let connectedOnce = false;
      while (!abort.signal.aborted) {
        let renew = false;
        try {
          const response = await authedStream(NOTIFICATIONS_STREAM_URL_PATH, null, {
            method: "GET",
            signal: abort.signal,
            headers: lastEventId ? { "Last-Event-ID": lastEventId } : {},
          });
          if (!response.body) throw new Error("no body");
          for await (const event of readSse(response.body)) {
            if (event.id) lastEventId = event.id;
            if (event.event === "hello") attempt = 0;
            if (event.event === "reauth") invalidateTokenCache();
            if (event.event === "reauth" || event.event === "reconnect") {
              renew = true;
              break;
            }
            if (event.event === "hello") {
              if (connectedOnce) deliver({ event: "hello" });
              connectedOnce = true;
            } else if (event.event === "resync") deliver({ event: "resync" });
            else if (event.event === "notification" || event.event === "read") deliver({ event: event.event, data: JSON.parse(event.data) } as StreamMessage);
            if (event.event === "notification") playNotificationSound();
          }
        } catch {
          if (abort.signal.aborted) return;
        }
        await sleep(renew ? 0 : backoff(attempt++), abort.signal);
      }
    };

    if (typeof navigator !== "undefined" && navigator.locks) {
      navigator.locks.request(LOCK, { signal: abort.signal }, lead).catch(() => undefined);
    } else {
      void lead();
    }

    return () => {
      relock();
      abort.abort();
      channel?.close();
    };
  }, [locale]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return toast ? <NotificationToast item={toast} subdomain={platform?.subdomain ?? null} onClose={() => setToast(null)} /> : null;
}

function NotificationToast({ item, subdomain, onClose }: { item: AppNotification; subdomain: string | null; onClose: () => void }) {
  const t = useTranslations("header");
  const router = useRouter();
  const scope: NotificationScope = subdomain ? { kind: "platform", subdomain } : { kind: "account" };
  const mark = useMarkNotificationsRead(scope);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 end-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] items-start gap-3 rounded-2xl border bg-card p-4 shadow-lg"
    >
      <IconBadge icon={notificationIcon(item.type)} size="md" tone={item.urgency === "high" ? "danger" : "brand"} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold">{item.title}</p>
        <p className="text-xs leading-5 text-muted-foreground">{item.body}</p>
        {item.link && (
          <Button
            size="sm"
            variant="outline"
            className="mt-1 h-7"
            onClick={() => {
              onClose();
              mark.mutate({ ids: [item._id] });
              router.push(scope.kind === "platform" ? notificationHref(scope.subdomain, item.link!) : item.link!);
            }}
          >
            {t("openNotification")}
          </Button>
        )}
      </div>
      <Button variant="ghost" size="icon" className="-me-1 -mt-1 size-7" aria-label={t("close")} onClick={onClose}>
        <IconX />
      </Button>
    </div>
  );
}
