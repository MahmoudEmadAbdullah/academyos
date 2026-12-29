"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import { REISSUE_STUDENT_CARD, SCAN_STUDENT_CARD, STUDENT_CARDS } from "../_graphql/student-cards";
import type {
  AttendanceStatus,
  EnumKey,
  PlatformAccountStatus,
  StudentCardAttendance,
  StudentCardScanError,
} from "@academyos/enums";

export type StudentCard = {
  _id: string;
  name: string;
  code: string;
  version: number;
  token: string;
  svg: string;
  groups: { _id: string; name: string }[];
};

export type CardScanError = EnumKey<typeof StudentCardScanError>;
export type CardAttendanceState = EnumKey<typeof StudentCardAttendance>;

export type CardScan = {
  error: CardScanError | null;
  student: { _id: string; name: string; code: string | null; status: EnumKey<typeof PlatformAccountStatus> } | null;
  attendance: {
    state: CardAttendanceState;
    rejection: string | null;
    session: string | null;
    title: string | null;
    courseTitle: string | null;
    startsAt: string | null;
    status: EnumKey<typeof AttendanceStatus> | null;
    lateMinutes: number;
    checkedInAt: string | null;
  } | null;
};

export function useStudentCards(input: { group?: string | null; students?: string[] | null } | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["student-cards", subdomain, input],
    enabled: input !== null,
    queryFn: () =>
      fetchQuery<{ studentCards: { skipped: number; cards: StudentCard[] } }>({
        query: STUDENT_CARDS,
        variables: { input: { group: input?.group ?? null, students: input?.students ?? null } },
      }).then((data) => data.studentCards),
  });
}

export function useFetchStudentCard() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (student: string) =>
      fetchQuery<{ studentCards: { cards: StudentCard[] } }>({ query: STUDENT_CARDS, variables: { input: { students: [student], group: null } } }).then(
        (data) => data.studentCards.cards[0] ?? null,
      ),
  });
}

export function useReissueStudentCard() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (student: string) =>
      fetchQuery<{ reissueStudentCard: { card: StudentCard } }>({ query: REISSUE_STUDENT_CARD, variables: { student } }).then(
        (data) => data.reissueStudentCard.card,
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["student-cards", subdomain] }),
  });
}

export function useScanStudentCard() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (input: { card: string; attend: boolean }) =>
      fetchQuery<{ scanStudentCard: CardScan }>({ query: SCAN_STUDENT_CARD, variables: { input: { card: input.card, attend: input.attend } } }).then(
        (data) => data.scanStudentCard,
      ),
  });
}

export function looksLikeCard(text: string): string | null {
  const value = text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s\-–_.]/g, "");
  return /^\d{16,22}$/.test(value) ? value : null;
}

export function groupCardToken(token: string, code: string): string {
  const rest = token.slice(code.length);
  return [code, rest.slice(0, 2), rest.slice(2, 6), rest.slice(6)].filter(Boolean).join(" ");
}
