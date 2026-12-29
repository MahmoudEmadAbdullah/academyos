"use client";

import { useTranslations } from "next-intl";

import { SearchBar, type SearchChip, type SearchTab } from "@/components/custom/search-bar";

import type { StudentsStatusFilter } from "../../_hooks/use-students";

export function StudentsSearch({
  search,
  onSearchChange,
  status,
  onStatusChange,
  tabs,
  chips,
  onClearChip,
  onClearAll,
  pending,
  actions,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  status: StudentsStatusFilter;
  onStatusChange: (value: StudentsStatusFilter) => void;
  tabs: SearchTab<StudentsStatusFilter>[];
  chips: SearchChip[];
  onClearChip: (key: string) => void;
  onClearAll: () => void;
  pending?: boolean;
  actions?: React.ReactNode;
}) {
  const t = useTranslations("students");

  return (
    <SearchBar
      value={search}
      onValueChange={onSearchChange}
      placeholder={t("searchPlaceholder")}
      tabs={tabs}
      tab={status}
      onTabChange={onStatusChange}
      chips={chips}
      onClearChip={onClearChip}
      onClearAll={onClearAll}
      pending={pending}
      actions={actions && <div className="ms-auto flex flex-wrap gap-2">{actions}</div>}
    />
  );
}
