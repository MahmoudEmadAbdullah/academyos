"use client";

import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { IconChevronLeft, IconChevronRight, IconRotateClockwise, IconLockFilled } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { deviceWidth, type Device } from "../_utils/devices";

interface Props {
  url: string | null;
  connected: boolean;
  host: string;
  tabTitle: string;
  pageTitle?: string;
  onBack?: () => void;
  onForward?: () => void;
  device: Device;
  loading: boolean;
  ready: boolean;
  busy: boolean;
  error?: boolean;
  onRefresh: () => void;
  toolbar?: ReactNode;
}

const REVEAL_TIMEOUT_MS = 10_000;

function PageSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-6 overflow-hidden p-6" role="status">
      <div className="flex items-center gap-3">
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="h-3 w-24" />
        <div className="ms-auto flex gap-3">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-7 w-20 rounded-full" />
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 py-10">
        <Skeleton className="h-3 w-28 rounded-full" />
        <Skeleton className="h-7 w-2/3 max-w-md" />
        <Skeleton className="h-7 w-1/2 max-w-sm" />
        <Skeleton className="mt-2 h-3 w-3/4 max-w-lg" />
        <Skeleton className="mt-3 h-9 w-36 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-2.5">
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

const NAV =
  "grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:text-muted-foreground/35";

export const PreviewCanvas = forwardRef<HTMLIFrameElement, Props>(function PreviewCanvas(
  { url, connected, host, tabTitle, pageTitle, onBack, onForward, device, loading, ready, busy, error, onRefresh, toolbar },
  ref,
) {
  const t = useTranslations("theme");
  const width = deviceWidth(device);
  const frame = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState<number | null>(null);

  const [gaveUpOn, setGaveUpOn] = useState<string | null>(null);
  useEffect(() => {
    if (ready || !url) return;
    const timer = setTimeout(() => setGaveUpOn(url), REVEAL_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [ready, url]);
  const revealed = ready || (url !== null && gaveUpOn === url);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) =>
      setActual(Math.round(entry.contentRect.width)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex h-9 shrink-0 items-center gap-2.5 border-b border-[color-mix(in_oklch,var(--line)_55%,transparent)] bg-card px-3.5 text-xs text-muted-foreground">
        <span>{t("preview")}</span>
        {pageTitle && (
          <span className="truncate rounded-md bg-muted px-2 py-0.5 font-medium text-foreground/80">{pageTitle}</span>
        )}

        <span className="ms-auto flex shrink-0 items-center gap-3">
          {url && !loading && (
            <span
              className={cn("flex items-center gap-1.5", connected ? "text-muted-foreground" : "text-warning")}
              title={connected ? t("bridgeOn") : t("bridgeOff")}
            >
              <span className={cn("size-1.5 rounded-full", connected ? "bg-success" : "bg-warning")} />
              {connected ? t("live") : t("reloading")}
            </span>
          )}
          <span className="font-mono tabular-nums" dir="ltr">
            {actual ?? "—"} × auto
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="size-6 text-muted-foreground"
            aria-label={t("refreshPreview")}
            title={t("refreshPreview")}
            onClick={onRefresh}
            disabled={!url}
          >
            <IconRotateClockwise className={cn("size-3.5", busy && "animate-spin")} />
          </Button>
        </span>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 justify-center overflow-auto p-4">
          <div
            ref={frame}
            className="flex min-h-0 w-full flex-col overflow-hidden rounded-xl border bg-background shadow-[0_18px_50px_-24px_rgb(15_23_42_/_0.35)] transition-[max-width] duration-200"
            style={{ maxWidth: width ? `${width}px` : undefined }}
          >
            <div className="flex h-8 shrink-0 items-end gap-2 bg-muted/70 px-3">
              <div className="flex items-center gap-1.5 self-center" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-foreground/15" />
                <span className="size-2.5 rounded-full bg-foreground/15" />
                <span className="size-2.5 rounded-full bg-foreground/15" />
              </div>
              <div className="flex h-[26px] min-w-0 max-w-[60%] items-center gap-1.5 rounded-t-lg bg-background px-2.5 text-[11px] font-medium text-foreground/80">
                <span className="size-3 shrink-0 rounded-[3px] bg-primary/25" aria-hidden="true" />
                <span className="truncate">{tabTitle}</span>
              </div>
            </div>
            <div className="flex h-8 shrink-0 items-center gap-1.5 border-b bg-background px-2.5">
              <span className="flex">
                <button type="button" disabled={!onBack} onClick={onBack} aria-label={t("previewBack")} title={t("previewBack")} className={NAV}>
                  <IconChevronRight className="size-4 ltr:rotate-180" />
                </button>
                <button type="button" disabled={!onForward} onClick={onForward} aria-label={t("previewForward")} title={t("previewForward")} className={NAV}>
                  <IconChevronLeft className="size-4 ltr:rotate-180" />
                </button>
              </span>
              <div
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-muted/70 px-2.5 py-1 text-[11px] text-muted-foreground"
                dir="ltr"
              >
                <IconLockFilled className="size-3 shrink-0" />
                <span className="truncate">{host}</span>
              </div>
            </div>

            {loading ? (
              <PageSkeleton />
            ) : error || !url ? (
              <div className="grid flex-1 place-items-center p-6 text-center">
                <p className="text-sm text-destructive">{t("previewExpired")}</p>
              </div>
            ) : (
              <div className="relative flex min-h-0 flex-1 flex-col">
                <iframe
                  ref={ref}
                  title={t("preview")}
                  className={cn("min-h-0 flex-1 border-0 transition-opacity duration-300", revealed ? "opacity-100" : "opacity-0")}
                  src={url}
                />
                <div
                  aria-hidden={revealed}
                  className={cn(
                    "absolute inset-0 flex flex-col bg-background transition-opacity duration-300",
                    revealed ? "pointer-events-none opacity-0" : "opacity-100",
                  )}
                >
                  <PageSkeleton />
                </div>
              </div>
            )}
          </div>
        </div>

        {toolbar && (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4">
            <div className="pointer-events-auto max-w-full">{toolbar}</div>
          </div>
        )}
      </div>
    </div>
  );
});
