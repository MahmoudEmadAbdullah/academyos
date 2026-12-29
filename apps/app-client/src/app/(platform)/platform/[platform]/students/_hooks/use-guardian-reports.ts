"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { EnumKey, GuardianReportEmail as GuardianReportEmailEnum } from "@academyos/enums";

const GUARDIAN_REPORTS_LOG = `
  query GuardianReportsLog($page: Int) {
    guardianReportsLog(page: $page) { total rows { _id day email children emailStatus openedAt createdAt } }
  }
`;

export const REPORT_TIMES = ["18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"] as const;

export type GuardianReportEmail = EnumKey<typeof GuardianReportEmailEnum>;
export type GuardianReportLogRow = {
  _id: string;
  day: string;
  email: string;
  children: string[];
  emailStatus: GuardianReportEmail;
  openedAt: string | null;
  createdAt: string | null;
};

export function useGuardianReportsLog(page: number, enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["guardian-reports", subdomain, page],
    enabled,
    queryFn: () =>
      fetchQuery<{ guardianReportsLog: { total: number; rows: GuardianReportLogRow[] } }>({ query: GUARDIAN_REPORTS_LOG, variables: { page } }).then(
        (data) => data.guardianReportsLog,
      ),
  });
}
