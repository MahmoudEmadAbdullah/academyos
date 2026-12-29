"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { IconPhoto, IconPlayerPlay, IconX } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { MediaPickerDialog } from "@/components/media/media-library-dialog";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { Media, MediaKind } from "@/lib/types/platforms";

import MEDIA_PICKER from "@/app/(platform)/platform/[platform]/courses/_graphql/queries/media-picker";

type PickedMedia = Pick<Media, "_id" | "scid" | "file" | "fileUrl" | "kind">;

const MEDIA_PREFIX = "media://";
const ASSET_PREFIX = "asset://";

const LIMIT = 60;

function useLibrary(kind: MediaKind, enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["media-picker", subdomain, kind],
    enabled,
    queryFn: () =>
      fetchQuery<{ platformMedia: { data: PickedMedia[] } }>({
        query: MEDIA_PICKER,
        variables: { input: { kind, limit: LIMIT, page: 1, sort: "-createdAt" } },
      }).then((data) => data.platformMedia.data),
  });
}

export function MediaField({
  value,
  accept = "IMAGE",
  disabled,
  onCommit,
}: {
  value: unknown;
  accept?: MediaKind;
  disabled?: boolean;
  onCommit: (value: string | undefined) => void;
}) {
  const t = useTranslations("theme.picker");
  const ref = typeof value === "string" ? value : "";
  const scid = ref.startsWith(MEDIA_PREFIX) ? ref.slice(MEDIA_PREFIX.length) : null;
  const library = useLibrary(accept, Boolean(scid));
  const picked = scid ? library.data?.find((item) => item.scid === scid) : undefined;
  const Icon = accept === "VIDEO" ? IconPlayerPlay : IconPhoto;

  return (
    <div className="space-y-2">
      {ref ? (
        <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-2">
          {picked?.fileUrl && accept === "IMAGE" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picked.fileUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
          ) : (
            <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              <Icon className="size-5" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {ref.startsWith(ASSET_PREFIX) ? t("mediaDefault") : picked?.file ?? t("mediaSelected")}
            </span>
            {ref.startsWith(ASSET_PREFIX) ? (
              <span className="block text-[11px] text-muted-foreground">{t("mediaDefaultHint")}</span>
            ) : null}
          </span>
          <button
            type="button"
            disabled={disabled}
            aria-label={t("remove")}
            className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onCommit(undefined)}
          >
            <IconX className="size-3.5" />
          </button>
        </div>
      ) : null}

      <MediaPickerDialog
        kind={accept}
        label={t(ref ? "mediaChange" : "mediaPick")}
        disabled={disabled}
        trigger={<Button variant="outline" className="w-full" type="button" />}
        onPick={(media) => onCommit(`${MEDIA_PREFIX}${media.scid}`)}
      >
        <Icon data-icon="inline-start" />
        {t(ref ? "mediaChange" : "mediaPick")}
      </MediaPickerDialog>
    </div>
  );
}

