"use client";

import { useConfirm } from "@/components/providers/components/confirm.provider";
import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import type { SearchChip, SearchTab } from "@/components/custom/search-bar";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { ApiError } from "@/lib/apis/graphql-client";
import type { Media, MediaKind } from "@/lib/types/platforms";

import {
  useDeleteMedia,
  useMediaUsage,
  usePlatformMedia,
  useUploadMedia,
} from "./use-platform-media";

export type MediaKindFilter = MediaKind | "ALL";

const KINDS: { value: MediaKindFilter; labelKey: string }[] = [
  { value: "ALL", labelKey: "filterAll" },
  { value: "IMAGE", labelKey: "filterImage" },
  { value: "VIDEO", labelKey: "filterVideo" },
  { value: "AUDIO", labelKey: "filterAudio" },
  { value: "DOCUMENT", labelKey: "filterDocument" },
];

export function useMedia() {
  const confirm = useConfirm();
  const t = useTranslations("media");
  const { can } = usePlatform();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(24);
  const [kind, setKindState] = useState<MediaKindFilter>("ALL");
  const [search, setSearchState] = useState("");
  const [selected, setSelected] = useState<Media | null>(null);

  const editable = can("PLATFORM_MEDIA_WRITE");

  const query = usePlatformMedia({
    page,
    limit: pageSize,
    kind: kind === "ALL" ? undefined : kind,
    search: search.trim() || undefined,
  });

  const usage = useMediaUsage();
  const uploadsOff = usage.data?.uploadsEnabled === false;

  const upload = useUploadMedia();
  const remove = useDeleteMedia();

  const tabs = useMemo<SearchTab<MediaKindFilter>[]>(
    () => KINDS.map((option) => ({ value: option.value, label: t(option.labelKey) })),
    [t],
  );

  const chips = useMemo<SearchChip[]>(() => {
    const active: SearchChip[] = [];

    if (search.trim()) {
      active.push({ key: "search", label: t("fileName"), value: search.trim() });
    }
    if (kind !== "ALL") {
      active.push({
        key: "kind",
        label: t("kind"),
        value: tabs.find((tab) => tab.value === kind)!.label,
      });
    }

    return active;
  }, [search, kind, t, tabs]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const setKind = useCallback((value: MediaKindFilter) => {
    setKindState(value);
    setPage(1);
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPage(1);
  }, []);

  const clearChip = useCallback(
    (key: string) => {
      if (key === "search") setSearch("");
      if (key === "kind") setKind("ALL");
    },
    [setSearch, setKind],
  );

  const clearAll = useCallback(() => {
    setSearchState("");
    setKindState("ALL");
    setPage(1);
  }, []);

  const refresh = query.refetch;

  const uploadFile = useCallback(
    async (file?: File) => {
      if (!file) return;

      try {
        await upload.mutateAsync(file);
        setPage(1);
        await refresh();
      } catch {
      }
    },
    [upload, refresh],
  );

  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      setProgress(files.length > 1 ? { done: 0, total: files.length } : null);

      try {
        for (const [index, file] of files.entries()) {
          await upload.mutateAsync(file);
          if (files.length > 1) setProgress({ done: index + 1, total: files.length });
        }
      } catch {
      } finally {
        setProgress(null);
        setPage(1);
        await refresh();
      }
    },
    [upload, refresh],
  );

  const deleteItem = useCallback(
    async (item: Media) => {
      const ok = await confirm({
        title: t("delete"),
        description: t("deleteWarning"),
        confirmLabel: t("deleteConfirm"),
        destructive: true,
      });
      if (!ok) return;

      try {
        await remove.mutateAsync(item._id);
        if (selected?._id === item._id) setSelected(null);
        await refresh();
      } catch {
      }
    },
    [confirm, t, remove, selected, refresh],
  );

  const deleteSelected = useCallback(async () => {
    if (!selected) return;

    try {
      await remove.mutateAsync(selected._id);
      setSelected(null);
      await refresh();
    } catch {
    }
  }, [selected, remove, refresh]);

  const failure = upload.error ?? remove.error;
  const failureMessage =
    failure instanceof ApiError
      ? failure.message
      : failure instanceof Error && failure.message.startsWith("UPLOAD_FAILED")
        ? t("uploadFailed")
        : failure
          ? t("error")
          : null;

  return {
    items: query.data?.data ?? [],
    pagination: query.data?.pagination,
    isPending: query.isPending,
    isFetching: query.isFetching,
    error: query.error,
    refresh,
    search,
    setSearch,
    kind,
    setKind,
    tabs,
    chips,
    clearChip,
    clearAll,
    filtering: chips.length > 0,
    setPage,
    setPageSize,
    editable,
    uploadsOff,
    canUpload: editable && !uploadsOff,
    uploadFile,
    uploadFiles,
    uploadProgress: progress,
    uploading: upload.isPending || progress !== null,
    deleteItem,
    deleteSelected,
    deleting: remove.isPending,
    failureMessage,
    selected,
    setSelected,
  };
}
