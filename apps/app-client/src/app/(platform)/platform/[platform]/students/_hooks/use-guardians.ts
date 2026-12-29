"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { PageInfo } from "@academyos/frontend-shared/components/custom/data-pager";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  EnumKey,
  GuardianChannel,
  GuardianConsentBy,
  GuardianMessageKind,
  GuardianMessageStatus,
} from "@academyos/enums";

const GUARDIAN_FIELDS = `name relation phone email consentAt consentBy optOutAt`;

const STUDENT_GUARDIAN = `
  query StudentGuardian($platformAccount: ID!) {
    studentGuardian(platformAccount: $platformAccount) { success data { ${GUARDIAN_FIELDS} } }
  }
`;
const SAVE_STUDENT_GUARDIAN = `
  mutation SaveStudentGuardian($input: ApiSaveStudentGuardianInput!) {
    saveStudentGuardian(input: $input) { success message data { ${GUARDIAN_FIELDS} } }
  }
`;
const GUARDIAN_SETTINGS = `
  query GuardianSettings {
    guardianSettings { success data { examResults monthly contactPhone whatsapp dailyReport dailyReportTime } }
  }
`;
const SAVE_GUARDIAN_SETTINGS = `
  mutation SaveGuardianSettings($input: ApiSaveGuardianSettingsInput!) {
    saveGuardianSettings(input: $input) { success message data { examResults monthly contactPhone whatsapp dailyReport dailyReportTime } }
  }
`;
const GUARDIAN_MESSAGES = `
  query GuardianMessages($input: ApiGuardianMessagesInput) {
    guardianMessages(input: $input) {
      success
      data { _id platformAccount name kind channel status error createdAt }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export const GUARDIAN_RELATIONS = ["FATHER", "MOTHER", "BROTHER", "SISTER", "GRANDPARENT", "UNCLE", "AUNT", "OTHER"] as const;
export type GuardianRelation = (typeof GUARDIAN_RELATIONS)[number];

export type Guardian = {
  name: string | null;
  relation: GuardianRelation | null;
  phone: string | null;
  email: string | null;
  consentAt: string | null;
  consentBy: EnumKey<typeof GuardianConsentBy> | null;
  optOutAt: string | null;
};

export type GuardianSettings = {
  examResults: boolean;
  monthly: boolean;
  contactPhone: string | null;
  whatsapp: boolean;
  dailyReport: boolean;
  dailyReportTime: string;
};

export type GuardianMessage = {
  _id: string;
  platformAccount: string;
  name: string | null;
  kind: EnumKey<typeof GuardianMessageKind>;
  channel: EnumKey<typeof GuardianChannel> | null;
  status: EnumKey<typeof GuardianMessageStatus>;
  error: string | null;
  createdAt: string | null;
};

export function useStudentGuardian(platformAccount: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["guardians", subdomain, "student", platformAccount],
    queryFn: () =>
      fetchQuery<{ studentGuardian: { data: Guardian | null } }>({ query: STUDENT_GUARDIAN, variables: { platformAccount } }).then(
        (data) => data.studentGuardian.data,
      ),
  });
}

export function useSaveStudentGuardian(platformAccount: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (input: { name: string; relation: GuardianRelation | null; phone: string; email: string; consent: boolean }) =>
      fetchQuery({ query: SAVE_STUDENT_GUARDIAN, variables: { input: { platformAccount, ...input } } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["guardians", subdomain] });
      void queryClient.invalidateQueries({ queryKey: ["student-roster", subdomain] });
    },
  });
}

export function useGuardianSettings() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["guardians", subdomain, "settings"],
    queryFn: () => fetchQuery<{ guardianSettings: { data: GuardianSettings } }>({ query: GUARDIAN_SETTINGS }).then((data) => data.guardianSettings.data),
  });
}

export function useSaveGuardianSettings() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (input: Partial<Pick<GuardianSettings, "examResults" | "monthly" | "contactPhone" | "dailyReport" | "dailyReportTime">>) => fetchQuery({ query: SAVE_GUARDIAN_SETTINGS, variables: { input } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["guardians", subdomain] }),
  });
}

export function useGuardianMessages(page: number) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["guardians", subdomain, "messages", page],
    queryFn: () =>
      fetchQuery<{ guardianMessages: { data: GuardianMessage[]; pagination: PageInfo } }>({
        query: GUARDIAN_MESSAGES,
        variables: { input: { page, limit: 30 } },
      }).then((data) => data.guardianMessages),
  });
}
