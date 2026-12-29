"use client";

import { useState } from "react";
import {
  IconExternalLink as ExternalLink,
  IconPhoto,
  IconTrash as Trash2,
  IconAlertCircle as AlertCircle,
  IconX as X,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Label } from "@academyos/frontend-shared/components/ui/label";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { useUpdateMedia } from "../../_hooks/use-platform-media";
import { ApiError } from "@/lib/apis/graphql-client";
import { formatBytes, formatDuration } from "@academyos/frontend-shared/lib/utils/format";
import type { Media } from "@/lib/types/platforms";

export function MediaDetails({
  media,
  editable,
  deleting,
  onClose,
  onSaved,
  onDelete,
}: {
  media: Media;
  editable: boolean;
  deleting: boolean;
  onClose: () => void;
  onSaved: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("media");
  const update = useUpdateMedia();

  const [title, setTitle] = useState(media.title ?? "");
  const [alt, setAlt] = useState(media.alt ?? "");
  const [confirming, setConfirming] = useState(false);

  const save = async () => {
    try {
      await update.mutateAsync({
        media: media._id,
        title: title.trim() || undefined,
        alt: alt.trim() || undefined,
      });
      onSaved();
    } catch {
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={t("close")}
        onClick={onClose}
        className="absolute inset-0 bg-foreground/20 backdrop-blur-[1px]"
      />

      <aside className="relative flex h-full w-full max-w-sm flex-col overflow-y-auto border-s border-border bg-card p-4 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-base font-semibold">{t("details")}</h2>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("close")}>
            <X className="size-4" />
          </Button>
        </div>

        <div className="mt-3 overflow-hidden rounded-xl border border-border bg-muted/40">
          <SafeImage
            src={media.kind === "IMAGE" ? media.fileUrl : null}
            alt={media.alt ?? ""}
            className="aspect-video w-full"
            imgClassName="object-contain"
            fallback={<IconPhoto className="size-10 text-primary" strokeWidth={1.8} />}
          />
        </div>

        <dl className="mt-3 space-y-1.5 text-xs">
          <Row label={t("fileName")} value={<LtrText>{media.file}</LtrText>} />
          <Row label={t("kind")} value={media.kind} />
          <Row label={t("size")} value={formatBytes(media.sizeInBytes)} />
          {media.width && media.height && (
            <Row
              label={t("dimensions")}
              value={<LtrText numeric>{`${media.width} × ${media.height}`}</LtrText>}
            />
          )}
          {media.durationSec ? (
            <Row
              label={t("duration")}
              value={
                <LtrText numeric>{formatDuration(media.durationSec)}</LtrText>
              }
            />
          ) : null}
          <Row
            label={t("status")}
            value={media.status === "READY" ? t("ready") : t("pending")}
          />
        </dl>

        {media.fileUrl && (
          <a
            href={media.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline"
          >
            {t("openFile")}
            <ExternalLink className="size-3" />
          </a>
        )}

        {editable && (
          <div className="mt-4 space-y-3 border-t border-border/60 pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="media-title">{t("titleLabel")}</Label>
              <Input
                id="media-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={update.isPending}
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="media-alt">{t("altLabel")}</Label>
              <Input
                id="media-alt"
                value={alt}
                onChange={(event) => setAlt(event.target.value)}
                disabled={update.isPending}
                className="h-10"
              />
              <p className="text-xs text-muted-foreground">{t("altHint")}</p>
            </div>

            {update.isError && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>
                  {update.error instanceof ApiError
                    ? update.error.message
                    : t("error")}
                </AlertDescription>
              </Alert>
            )}

            <Button onClick={save} disabled={update.isPending} className="w-full">
              {update.isPending && <Spinner className="size-3.5" />}
              {t("save")}
            </Button>
          </div>
        )}

        {editable && (
          <div className="mt-auto space-y-2 border-t border-border/60 pt-4">
            {confirming ? (
              <>
                <p className="text-xs text-muted-foreground">{t("deleteWarning")}</p>
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    className="flex-1"
                    disabled={deleting}
                    onClick={onDelete}
                  >
                    {deleting ? <Spinner className="size-3.5" /> : <Trash2 className="size-3.5" />}
                    {t("deleteConfirm")}
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirming(false)}>
                    {t("cancel")}
                  </Button>
                </div>
              </>
            ) : (
              <Button
                variant="ghost"
                className="w-full text-destructive"
                onClick={() => setConfirming(true)}
              >
                <Trash2 className="size-3.5" />
                {t("delete")}
              </Button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate">{value}</dd>
    </div>
  );
}
