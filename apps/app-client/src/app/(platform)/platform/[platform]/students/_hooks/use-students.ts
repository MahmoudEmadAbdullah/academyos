"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import type { SearchChip, SearchTab } from "@/components/custom/search-bar";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import type { PlatformAccountStatus, PlatformStudent } from "@/lib/types/platforms";

import { usePlatformStudents, useSetStudentStatus } from "./use-platform-students";

export type StudentsStatusFilter = PlatformAccountStatus | "ALL";

export function useStudents() {
  const t = useTranslations("students");
  const { can } = usePlatform();
  const confirm = useConfirm();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(24);
  const [status, setStatusState] = useState<StudentsStatusFilter>("ALL");
  const [search, setSearchState] = useState("");

  const editable = can("PLATFORM_STUDENTS_WRITE");

  const query = usePlatformStudents({
    page,
    limit: pageSize,
    search: search.trim() || undefined,
    status: status === "ALL" ? undefined : status,
  });

  const {
    mutate: setStudentStatus,
    isPending: statusPending,
    isError: statusFailed,
  } = useSetStudentStatus();

  const tabs = useMemo<SearchTab<StudentsStatusFilter>[]>(
    () => [
      { value: "ALL", label: t("filterAll") },
      { value: "ACTIVE", label: t("filterActive") },
      { value: "SUSPENDED", label: t("filterSuspended") },
    ],
    [t],
  );

  const chips = useMemo<SearchChip[]>(() => {
    const active: SearchChip[] = [];

    if (search.trim()) {
      active.push({ key: "search", label: t("colStudent"), value: search.trim() });
    }
    if (status !== "ALL") {
      active.push({
        key: "status",
        label: t("colStatus"),
        value: tabs.find((tab) => tab.value === status)!.label,
      });
    }

    return active;
  }, [search, status, t, tabs]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const setStatus = useCallback((value: StudentsStatusFilter) => {
    setStatusState(value);
    setPage(1);
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPage(1);
  }, []);

  const clearChip = useCallback(
    (key: string) => {
      if (key === "search") setSearch("");
      if (key === "status") setStatus("ALL");
    },
    [setSearch, setStatus],
  );

  const clearAll = useCallback(() => {
    setSearchState("");
    setStatusState("ALL");
    setPage(1);
  }, []);

  const toggleStatus = useCallback(
    async (student: PlatformStudent) => {
      const next = student.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

      if (next === "SUSPENDED") {
        const ok = await confirm({
          title: t("suspend"),
          description: t("suspendConfirm"),
          confirmLabel: t("suspend"),
          destructive: true,
        });
        if (!ok) return;
      }

      setStudentStatus({ student: student._id, status: next });
    },
    [confirm, t, setStudentStatus],
  );

  return {
    rows: query.data?.data ?? [],
    pagination: query.data?.pagination,
    isPending: query.isPending,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
    search,
    setSearch,
    status,
    setStatus,
    tabs,
    chips,
    clearChip,
    clearAll,
    filtering: chips.length > 0,
    setPage,
    setPageSize,
    editable,
    toggleStatus,
    statusPending,
    statusFailed,
  };
}
