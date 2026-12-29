"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";

import { useStudents } from "../_hooks/use-students";
import { ExportCsvButton } from "@academyos/frontend-shared/components/custom/export-csv-button";
import { useFetch } from "@/hooks/core/use-fetch";
import { collectPages } from "@academyos/frontend-shared/lib/utils/csv";

import PLATFORM_STUDENTS from "../_graphql/queries/platform-students";
import { StudentsSearch } from "./_custom/students-search";
import { StudentsTable } from "./_custom/students-table";
import { StudentAccessDialog } from "./access/student-access-dialog";
import { StudentDetailsDialog } from "./student-details-dialog";
import { InviteStudentsDialog } from "./invite-students-dialog";
import { AddStudentDialog } from "./add-student-dialog";
import type { PlatformStudent } from "@/lib/types/platforms";

export function StudentsView() {
  const t = useTranslations("students");
  const students = useStudents();
  const [accessOf, setAccessOf] = useState<PlatformStudent | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);

  const detailsOf = students.rows.find((row) => row._id === detailsId) ?? null;

  const fetchQuery = useFetch();
  const exportStudents = async () => {
    const rows = await collectPages((page) =>
      fetchQuery<{ platformStudents: { data: PlatformStudent[]; pagination: { hasNext: boolean } } }>({
        query: PLATFORM_STUDENTS,
        variables: {
          input: {
            page,
            limit: 100,
            search: students.search.trim() || undefined,
            status: students.status === "ALL" ? undefined : students.status,
          },
        },
      }).then((data) => data.platformStudents),
    );

    return {
      headers: [t("colName"), t("colEmail"), t("colPhone"), t("colStatus"), t("colJoined"), t("colLastSeen")],
      rows: rows.map((row) => [
        row.displayName ?? row.fullname,
        row.email,
        row.phone,
        row.status === "ACTIVE" ? t("active") : t("suspended"),
        row.joinedAt?.slice(0, 10),
        row.lastSeenAt?.slice(0, 10),
      ]),
    };
  };

  return (
    <div className="flex flex-col gap-4">
      <StudentsSearch
        search={students.search}
        onSearchChange={students.setSearch}
        status={students.status}
        onStatusChange={students.setStatus}
        tabs={students.tabs}
        chips={students.chips}
        onClearChip={students.clearChip}
        onClearAll={students.clearAll}
        pending={students.isFetching}
        actions={
          <>
            {students.editable && <AddStudentDialog />}
            {students.editable && <InviteStudentsDialog />}
            <ExportCsvButton label={t("export")} failedLabel={t("exportFailed")} filename="students" load={exportStudents} />
          </>
        }
      />

      {students.statusFailed && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{t("loadError")}</AlertDescription>
        </Alert>
      )}

      <StudentsTable
        rows={students.rows}
        pagination={students.pagination}
        isPending={students.isPending}
        isFetching={students.isFetching}
        error={students.error}
        onRetry={students.refetch}
        onPageChange={students.setPage}
        onPageSizeChange={students.setPageSize}
        editable={students.editable}
        onToggle={students.toggleStatus}
        onAccess={setAccessOf}
        onDetails={(student) => setDetailsId(student._id)}
        togglePending={students.statusPending}
        filtering={students.filtering}
        onClearFilters={students.clearAll}
      />

      <StudentDetailsDialog
        student={detailsOf}
        editable={students.editable}
        togglePending={students.statusPending}
        onClose={() => setDetailsId(null)}
        onAccess={(student) => {
          setDetailsId(null);
          setAccessOf(student);
        }}
        onToggle={students.toggleStatus}
      />

      <StudentAccessDialog student={accessOf} editable={students.editable} onClose={() => setAccessOf(null)} />
    </div>
  );
}
