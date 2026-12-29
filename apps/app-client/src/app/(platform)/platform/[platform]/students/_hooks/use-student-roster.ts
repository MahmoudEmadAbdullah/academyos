"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import { SAVE_STUDENT_NOTE, STUDENT_ROSTER } from "../_graphql/student-roster";
import type { GuardianRelation } from "./use-guardians";
import type { EnumValue, PlatformAccountStatus } from "@academyos/enums";

export { STUDENT_NOTE_MAX } from "@academyos/constants";

export type RosterRef = { id: string; name: string };

export type RosterStudent = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  code: string | null;
  status: EnumValue<typeof PlatformAccountStatus>;
  joinedAt: string | null;
  note: string | null;
  allCourses: boolean;
  dueMinor: number | null;
  guardian: { name: string | null; relation: GuardianRelation | null; phone: string | null; email: string | null; consent: boolean; optedOut: boolean } | null;
  groups: RosterRef[];
  courses: RosterRef[];
  attendance: { present: number; late: number; absent: number; excused: number; rate: number | null } | null;
};

export type StudentRoster = {
  truncated: boolean;
  withAttendance: boolean;
  withFees: boolean;
  currency: string | null;
  courses: { id: string; title: string; instructors: RosterRef[] }[];
  groups: RosterRef[];
  instructors: RosterRef[];
  students: RosterStudent[];
};

export type RosterFilter = { group: string | null; course: string | null; instructor: string | null; status: EnumValue<typeof PlatformAccountStatus> | null };

export function useStudentRoster(filter: RosterFilter) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["student-roster", subdomain, filter],
    placeholderData: keepPreviousData,
    queryFn: () => fetchQuery<{ studentRoster: StudentRoster }>({ query: STUDENT_ROSTER, variables: { input: filter } }).then((data) => data.studentRoster),
  });
}

export function useSaveStudentNote() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (input: { student: string; note: string }) =>
      fetchQuery<{ saveStudentNote: { note: string | null } }>({ query: SAVE_STUDENT_NOTE, variables: { input } }).then((data) => ({
        student: input.student,
        note: data.saveStudentNote.note,
      })),
    onSuccess: ({ student, note }) =>
      queryClient.setQueriesData<StudentRoster>({ queryKey: ["student-roster", subdomain] }, (old) =>
        old ? { ...old, students: old.students.map((row) => (row.id === student ? { ...row, note } : row)) } : old,
      ),
  });
}
