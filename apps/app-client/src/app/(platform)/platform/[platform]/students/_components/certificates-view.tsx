"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { IconCertificate } from "@easy-edu/icons";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { DataTable, type DataColumn, type PageInfo } from "@/components/custom/data-table";
import { ExportCsvButton } from "@academyos/frontend-shared/components/custom/export-csv-button";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useFetch } from "@/hooks/core/use-fetch";
import { collectPages } from "@academyos/frontend-shared/lib/utils/csv";

import PLATFORM_CERTIFICATES from "../_graphql/queries/platform-certificates";

type CertificateRow = {
  code: string;
  rawCode: string;
  studentNameAr: string;
  studentNameEn: string;
  courseTitle: string;
  issuedAt: string;
  student: { _id: string; phone: string | null; email: string | null };
};

type CertificatesPage = { data: CertificateRow[]; pagination: PageInfo };

export function CertificatesView() {
  const t = useTranslations("certificates");
  const date = useDateFormat();
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  const load = (at: number, limit: number) =>
    fetchQuery<{ platformCertificates: CertificatesPage }>({
      query: PLATFORM_CERTIFICATES,
      variables: { page: at, limit },
    }).then((data) => data.platformCertificates);

  const certificates = useQuery({
    queryKey: ["platform-certificates", subdomain, page, pageSize],
    queryFn: () => load(page, pageSize),
    placeholderData: (previous) => previous,
  });

  const columns = useMemo<DataColumn<CertificateRow>[]>(
    () => [
      {
        key: "nameAr",
        label: t("colStudent"),
        primary: true,
        sortValue: (row) => row.studentNameAr,
        cellClassName: "max-w-56",
        render: (row) => <span className="block truncate font-medium">{row.studentNameAr}</span>,
      },
      {
        key: "nameEn",
        label: t("colStudentEn"),
        sortValue: (row) => row.studentNameEn,
        cellClassName: "max-w-56",
        render: (row) => (
          <span className="block truncate" dir="ltr">
            {row.studentNameEn}
          </span>
        ),
      },
      {
        key: "course",
        label: t("colCourse"),
        sortValue: (row) => row.courseTitle,
        cellClassName: "max-w-64",
        render: (row) => <span className="block truncate">{row.courseTitle}</span>,
      },
      {
        key: "code",
        label: t("colCode"),
        num: true,
        render: (row) => <LtrText>{row.code}</LtrText>,
      },
      {
        key: "phone",
        label: t("colPhone"),
        num: true,
        render: (row) =>
          row.student.phone ? <LtrText>{row.student.phone}</LtrText> : <span className="text-muted-foreground">—</span>,
      },
      {
        key: "issuedAt",
        label: t("colIssued"),
        num: true,
        sortValue: (row) => row.issuedAt,
        render: (row) => date.long(row.issuedAt),
      },
    ],
    [t, date],
  );

  const exportAll = async () => {
    const rows = await collectPages((at) => load(at, 100));
    return {
      headers: [t("colStudent"), t("colStudentEn"), t("colCourse"), t("colCode"), t("colPhone"), t("colEmail"), t("colIssued")],
      rows: rows.map((row) => [
        row.studentNameAr,
        row.studentNameEn,
        row.courseTitle,
        row.code,
        row.student.phone,
        row.student.email,
        row.issuedAt.slice(0, 10),
      ]),
    };
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <ExportCsvButton label={t("export")} failedLabel={t("exportFailed")} filename="certificates" load={exportAll} />
      </div>

      <DataTable
        columns={columns}
        data={certificates.data?.data ?? []}
        rowKey={(row) => row.rawCode}
        isLoading={certificates.isPending}
        isFetching={certificates.isFetching}
        error={certificates.error}
        errorMessage={t("loadError")}
        onRetry={() => certificates.refetch()}
        caption={t("title")}
        pagination={certificates.data?.pagination}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        emptyState={
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconCertificate className="size-9 text-icon" aria-hidden="true" />
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        }
      />
    </div>
  );
}
