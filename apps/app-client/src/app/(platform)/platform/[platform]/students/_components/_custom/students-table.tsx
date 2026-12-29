"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn, type PageInfo } from "@/components/custom/data-table";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { PlatformStudent } from "@/lib/types/platforms";

import { StudentCell } from "./student-cell";
import { StudentRowMenu } from "./student-row-menu";
import { StudentsEmpty } from "./students-empty";

export function StudentsTable({
  rows,
  pagination,
  isPending,
  isFetching,
  error,
  onRetry,
  onPageChange,
  onPageSizeChange,
  editable,
  onToggle,
  onAccess,
  onDetails,
  togglePending,
  filtering,
  onClearFilters,
}: {
  rows: PlatformStudent[];
  pagination?: PageInfo;
  isPending: boolean;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  editable: boolean;
  onToggle: (student: PlatformStudent) => void;
  onAccess: (student: PlatformStudent) => void;
  onDetails: (student: PlatformStudent) => void;
  togglePending: boolean;
  filtering: boolean;
  onClearFilters: () => void;
}) {
  const t = useTranslations("students");
  const date = useDateFormat();

  const columns = useMemo<DataColumn<PlatformStudent>[]>(
    () => [
      {
        key: "student",
        label: t("colName"),
        primary: true,
        sortValue: (student) => student.displayName ?? student.fullname,
        render: (student) => <StudentCell student={student} />,
      },
      {
        key: "email",
        label: t("colEmail"),
        sortValue: (student) => student.email ?? "",
        cellClassName: "max-w-60",
        render: (student) =>
          student.email ? (
            <span className="block truncate text-muted-foreground" title={student.email}>
              <LtrText>{student.email}</LtrText>
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        key: "phone",
        label: t("colPhone"),
        num: true,
        render: (student) =>
          student.phone ? <LtrText>{student.phone}</LtrText> : <span className="text-muted-foreground">—</span>,
      },
      {
        key: "joinedAt",
        label: t("colJoined"),
        num: true,
        sortValue: (student) => student.joinedAt,
        render: (student) => date.long(student.joinedAt),
      },
      {
        key: "lastSeenAt",
        label: t("colLastSeen"),
        num: true,
        sortValue: (student) => student.lastSeenAt ?? "",
        render: (student) => (
          <span className={student.lastSeenAt ? undefined : "text-muted-foreground"}>
            {date.long(student.lastSeenAt)}
          </span>
        ),
      },
      {
        key: "status",
        label: t("colStatus"),
        render: (student) => (
          <Badge size="lg" variant={student.status === "ACTIVE" ? "default" : "muted"}>
            {student.status === "ACTIVE" ? t("active") : t("suspended")}
          </Badge>
        ),
      },
      {
        key: "actions",
        label: "",
        align: "end",
        actions: true,
        render: (student) => (
          <StudentRowMenu
            student={student}
            editable={editable}
            pending={togglePending}
            onDetails={onDetails}
            onAccess={onAccess}
            onToggle={onToggle}
          />
        ),
      },
    ],
    [t, date, editable, togglePending, onToggle, onAccess, onDetails],
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey={(student) => student._id}
      isLoading={isPending}
      isFetching={isFetching}
      error={error}
      errorMessage={t("loadError")}
      onRetry={onRetry}
      caption={t("title")}
      dimRow={(student) => student.status === "SUSPENDED"}
      pagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      emptyState={<StudentsEmpty filtering={filtering} onClear={onClearFilters} />}
    />
  );
}
