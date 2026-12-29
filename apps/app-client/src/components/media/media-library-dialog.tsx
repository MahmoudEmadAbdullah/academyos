"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { IconCheck, IconFile, IconPhoto, IconPlayerPlay, IconSearch, IconUpload } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import { useUploadsEnabled } from "@/hooks/platforms/use-media-usage";
import type { Media, MediaKind } from "@/lib/types/platforms";

import MEDIA_PICKER from "@/app/(platform)/platform/[platform]/courses/_graphql/queries/media-picker";
import { useUploadMedia } from "@/app/(platform)/platform/[platform]/media/_hooks/use-platform-media";

export type PickedMedia = Pick<Media, "_id" | "scid" | "file" | "fileUrl" | "kind" | "durationSec">;

const ICONS = { IMAGE: IconPhoto, VIDEO: IconPlayerPlay, DOCUMENT: IconFile, AUDIO: IconFile } as const;

const ACCEPT: Record<MediaKind, { mimes: string[]; maxMb: number; label: string }> = {
  IMAGE: { mimes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"], maxMb: 10, label: "JPG · PNG · WebP · SVG · GIF" },
  VIDEO: { mimes: ["video/mp4", "video/webm", "video/quicktime"], maxMb: 500, label: "MP4 · WebM · MOV" },
  DOCUMENT: {
    mimes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
    ],
    maxMb: 25,
    label: "PDF · Word · Excel · PowerPoint",
  },
  AUDIO: { mimes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/webm", "audio/ogg"], maxMb: 50, label: "MP3 · WAV · OGG" },
};

export function MediaPickerDialog({
  kind,
  label,
  disabled,
  trigger,
  children,
  onPick,
}: {
  kind: MediaKind;
  label: string;
  disabled?: boolean;
  trigger?: React.ReactElement;
  children?: React.ReactNode;
  onPick: (media: PickedMedia) => void;
}) {
  const t = useTranslations("mediaLibrary");
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={disabled}
        aria-label={children ? label : undefined}
        render={trigger ?? <Button variant="outline" size="sm" type="button" />}
      >
        {children ?? label}
      </DialogTrigger>
      <DialogContent className="gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b p-5">
          <DialogTitle>{t(`title.${kind}`)}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>
        {open && (
          <Library
            kind={kind}
            onCancel={() => setOpen(false)}
            onPick={(media) => {
              setOpen(false);
              onPick(media);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Library({ kind, onPick, onCancel }: { kind: MediaKind; onPick: (media: PickedMedia) => void; onCancel: () => void }) {
  const t = useTranslations("mediaLibrary");
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const uploadsEnabled = useUploadsEnabled();
  const upload = useUploadMedia();
  const input = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PickedMedia | null>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const accept = ACCEPT[kind];
  const Icon = ICONS[kind];
  const term = search.trim();

  const query = useQuery({
    queryKey: ["media-picker", subdomain, kind, term],
    queryFn: () =>
      fetchQuery<{ platformMedia: { data: PickedMedia[] } }>({
        query: MEDIA_PICKER,
        variables: { input: { kind, limit: 60, page: 1, sort: "-createdAt", ...(term ? { search: term } : {}) } },
      }).then((data) => data.platformMedia.data),
    placeholderData: (previous) => previous,
  });

  const send = (file?: File) => {
    setProblem(null);
    if (!file) return;
    if (!accept.mimes.includes(file.type)) return setProblem(t("wrongType", { types: accept.label }));
    if (file.size > accept.maxMb * 1024 * 1024) return setProblem(t("tooLarge", { size: accept.maxMb }));
    upload.mutate(file, {
      onSuccess: ({ media }) => {
        setSelected(media);
        void queryClient.invalidateQueries({ queryKey: ["media-picker", subdomain, kind] });
        void queryClient.invalidateQueries({ queryKey: ["platform-media"] });
      },
      onError: () => setProblem(t("uploadFailed")),
    });
  };

  const items = query.data ?? [];
  const list = selected && !items.some((row) => row._id === selected._id) ? [selected, ...items] : items;

  return (
    <>
      <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
        {uploadsEnabled ? (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              send(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors",
              dragging ? "border-primary bg-primary/5" : "border-border bg-muted/30",
            )}
          >
            {upload.isPending ? <Spinner className="size-7 text-primary" /> : <IconUpload className="size-7 text-primary" />}
            <p className="font-medium">{upload.isPending ? t("uploading") : t(`drop.${kind}`)}</p>
            <p className="text-xs text-muted-foreground">{t("limits", { types: accept.label, size: accept.maxMb })}</p>
            <input
              ref={input}
              type="file"
              accept={accept.mimes.join(",")}
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (input.current) input.current.value = "";
                send(file);
              }}
            />
            <Button type="button" variant="outline" size="sm" disabled={upload.isPending} onClick={() => input.current?.click()}>
              {t("fromDevice")}
            </Button>
          </div>
        ) : (
          <Alert>
            <AlertDescription>{t("uploadsDisabled")}</AlertDescription>
          </Alert>
        )}
        {problem && <p className="text-sm text-destructive">{problem}</p>}

        <div className="relative">
          <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="ps-9" />
        </div>

        {query.isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="aspect-square rounded-xl" />
            ))}
          </div>
        ) : list.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {list.map((media) => {
              const active = selected?._id === media._id;
              return (
                <button
                  key={media._id}
                  type="button"
                  onClick={() => setSelected(media)}
                  onDoubleClick={() => onPick(media)}
                  aria-pressed={active}
                  className={cn(
                    "group relative flex flex-col overflow-hidden rounded-xl border text-start transition focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active ? "border-primary ring-2 ring-primary/40" : "hover:border-primary/50",
                  )}
                >
                  {kind === "IMAGE" && media.fileUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={media.fileUrl} alt="" className="aspect-square w-full bg-muted object-cover" />
                  ) : (
                    <span className="grid aspect-square w-full place-items-center bg-muted/60 text-primary">
                      <Icon className="size-8" />
                    </span>
                  )}
                  <span className="truncate border-t px-2 py-1.5 text-xs" dir="auto">
                    {media.file}
                  </span>
                  {active && (
                    <span className="absolute top-2 start-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                      <IconCheck className="size-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">{term ? t("noResults") : t(`empty.${kind}`)}</p>
        )}
      </div>

      <DialogFooter className="border-t p-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button type="button" disabled={!selected || upload.isPending} onClick={() => selected && onPick(selected)}>
          {t(`choose.${kind}`)}
        </Button>
      </DialogFooter>
    </>
  );
}
