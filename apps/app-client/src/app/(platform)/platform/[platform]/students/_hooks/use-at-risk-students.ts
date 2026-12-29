"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import AT_RISK_STUDENTS from "../_graphql/queries/at-risk-students";
import NUDGE_STUDENTS from "../_graphql/mutations/nudge-students";
import type {
  EnumKey,
  RiskLevel as RiskLevelEnum,
  RiskReason as RiskReasonEnum,
} from "@academyos/enums";

export type RiskReason = EnumKey<typeof RiskReasonEnum>;
export type RiskLevel = EnumKey<typeof RiskLevelEnum>;

export type StudentContact = { name: string; email: string | null; phone: string | null };

export type AtRiskStudent = {
  platformAccount: string;
  contact: StudentContact;
  reasons: RiskReason[];
  level: RiskLevel;
  daysInactive: number;
  daysLeft: number | null;
  lastActivityAt: string | null;
  endsAt: string | null;
  progressPercent: number;
  lastNudgeAt: string | null;
};

export type AtRiskStudents = {
  cooldownDays: number;
  summary: { total: number; high: number; neverStarted: number; inactive: number; expiring: number };
  students: AtRiskStudent[];
  pagination: { page: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
};

export type NudgeResult = { message: string; sent: number; noEmail: number; recent: number };

export const AT_RISK_PAGE_SIZE = 20;

export function useAtRiskStudents(reason: RiskReason | null, page: number) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["at-risk-students", subdomain, reason, page],
    queryFn: () =>
      fetchQuery<{ atRiskStudents: AtRiskStudents }>({
        query: AT_RISK_STUDENTS,
        variables: { input: { reason, page, limit: AT_RISK_PAGE_SIZE } },
      }).then((data) => data.atRiskStudents),
    placeholderData: (previous) => previous,
  });
}

export function useNudgeStudents() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (platformAccounts: string[]) =>
      fetchQuery<{ nudgeStudents: NudgeResult }>({ query: NUDGE_STUDENTS, variables: { input: { platformAccounts } } }).then(
        (data) => data.nudgeStudents,
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["at-risk-students", subdomain] }),
  });
}
