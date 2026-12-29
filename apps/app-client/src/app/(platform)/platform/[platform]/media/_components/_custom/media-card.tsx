"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCheck, IconExternalLink, IconLink, IconLoader2, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { formatBytes, formatDuration, notAfter } from "@academyos/frontend-shared/lib/utils/format";
import type { Media, MediaKind } from "@/lib/types/platforms";

import { MediaKindIcon } from "./media-kind-icon";

const TONE: Record<MediaKind, string> = {
  IMAGE: "bg-muted/50 text-muted-foreground",
  VIDEO: "bg-primary/[0.07] text-primary",
  AUDIO: "bg-warning/10 text-warning",
  DOCUMENT: "bg-success/10 text-success",
};

const KIND_LABEL: Record<MediaKind, string> = {
  IMAGE: "kindImage",
  VIDEO: "kindVideo",
  AUDIO: "kindAudio",
  DOCUMENT: "kindDocument",
};

export function MediaCard({
  item,
  editable,
  deleting,
  onOpen,
  onDelete,
}: {
  item: Media;
  editable: boolean;
  deleting: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("media");
  const format = useFormatter();
  const now = useNow();
  const [copied, setCopied] = useState(false);

  const dimensions = item.width && item.height ? `${item.width}×${item.height}` : null;
  const duration = item.durationSec ? formatDuration(item.durationSec) : null;
  const stream = item.kind === "VIDEO" ? item.stream?.status : null;
  const shareable = (item.kind === "IMAGE" || item.kind === "AUDIO") && Boolean(item.fileUrl);

  const copy = async () => {
    if (!item.fileUrl) return;
    try {
      await navigator.clipboard.writeText(item.fileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
    }
  };

  return (
    <article className="group/tile flex h-full flex-col overflow-hidden rounded-xl border bg-card transition duration-200 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 motion-reduce:transition-none">
      <button
        type="button"
        onClick={onOpen}
        aria-label={t("openDetails", { name: item.title || item.file })}
        className={cn("relative flex aspect-square items-center justify-center overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", TONE[item.kind])}
      >
        {item.kind === "IMAGE" ? (
          <SafeImage
            src={item.previewUrl ?? item.fileUrl}
            alt={item.alt ?? item.title ?? ""}
            className="size-full object-cover transition duration-300 group-hover/tile:scale-[1.03] motion-reduce:transition-none"
            fallback={<MediaKindIcon kind={item.kind} className="size-6" />}
          />
        ) : (
          <span className="grid size-14 place-items-center rounded-full bg-background/80 shadow-sm ring-1 ring-current/10">
            <MediaKindIcon kind={item.kind} className="size-6" />
          </span>
        )}

        <span className="absolute start-2 top-2 rounded-full bg-foreground/75 px-2 py-0.5 text-[0.6875rem] font-medium text-background backdrop-blur-sm">
          {t(KIND_LABEL[item.kind])}
        </span>

        {duration && (
          <span className="absolute end-2 bottom-2 rounded-md bg-foreground/80 px-1.5 py-0.5 text-[0.6875rem] font-medium text-background" data-num dir="ltr">
            {duration}
          </span>
        )}

        {item.status === "PENDING" && (
          <span className="absolute end-2 top-2 rounded-md bg-warning px-1.5 py-0.5 text-[0.625rem] font-semibold text-white">
            {t("pending")}
          </span>
        )}
        {item.status !== "PENDING" && stream === "PROCESSING" && (
          <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-md bg-background/90 px-1.5 py-0.5 text-[0.625rem] font-semibold text-warning ring-1 ring-warning/30">
            <IconLoader2 className="size-3 animate-spin motion-reduce:animate-none" />
            {t("streamProcessing")}
          </span>
        )}
        {item.status !== "PENDING" && stream === "FAILED" && (
          <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-md bg-background/90 px-1.5 py-0.5 text-[0.625rem] font-semibold text-destructive ring-1 ring-destructive/30">
            <IconAlertTriangle className="size-3" />
            {t("streamFailed")}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2.5 border-t p-3">
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-sm font-semibold">{item.title || <LtrText>{item.file}</LtrText>}</p>
          {item.title && (
            <p className="truncate text-xs text-muted-foreground">
              <LtrText>{item.file}</LtrText>
            </p>
          )}
          <p className="flex flex-wrap items-center gap-x-1.5 text-[0.6875rem] text-muted-foreground">
            {dimensions && (
              <>
                <span data-num dir="ltr">
                  {dimensions}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span data-num>{formatBytes(item.sizeInBytes)}</span>
            {item.createdAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>{format.relativeTime(notAfter(item.createdAt, now), now)}</span>
              </>
            )}
          </p>
        </div>

        <div className="mt-auto flex items-center gap-1.5">
          {item.fileUrl ? (
            <Button
              size="sm"
              variant="secondary"
              className="min-w-0 flex-1"
              nativeButton={false}
              render={<a href={item.fileUrl} target="_blank" rel="noopener noreferrer" />}
            >
              <IconExternalLink data-icon="inline-start" />
              {t("view")}
            </Button>
          ) : (
            <span className="flex-1" />
          )}

          {shareable && (
            <Button size="icon-sm" variant="outline" aria-label={t(copied ? "copied" : "copyLink")} title={t(copied ? "copied" : "copyLink")} onClick={copy}>
              {copied ? <IconCheck className="text-success" /> : <IconLink />}
            </Button>
          )}

          {editable && (
            <Button
              size="icon-sm"
              variant="outline"
              className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
              aria-label={t("deleteNamed", { name: item.title || item.file })}
              title={t("delete")}
              disabled={deleting}
              onClick={onDelete}
            >
              <IconTrash />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
