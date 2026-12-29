"use client";

import { useTranslations } from "next-intl";

import { SearchBar, type SearchChip, type SearchTab } from "@/components/custom/search-bar";

import type { MediaKindFilter } from "../../_hooks/use-media";
import { UploadButton } from "./upload-button";

export function MediaSearch({
  search,
  onSearchChange,
  kind,
  onKindChange,
  tabs,
  chips,
  onClearChip,
  onClearAll,
  pending,
  canUpload,
  onFile,
  uploading,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  kind: MediaKindFilter;
  onKindChange: (value: MediaKindFilter) => void;
  tabs: SearchTab<MediaKindFilter>[];
  chips: SearchChip[];
  onClearChip: (key: string) => void;
  onClearAll: () => void;
  pending?: boolean;
  canUpload: boolean;
  onFile: (file?: File) => void;
  uploading: boolean;
}) {
  const t = useTranslations("media");

  return (
    <SearchBar
      value={search}
      onValueChange={onSearchChange}
      placeholder={t("searchPlaceholder")}
      tabs={tabs}
      tab={kind}
      onTabChange={onKindChange}
      chips={chips}
      onClearChip={onClearChip}
      onClearAll={onClearAll}
      pending={pending}
      actions={
        canUpload ? <UploadButton onFile={onFile} pending={uploading} /> : undefined
      }
    />
  );
}
