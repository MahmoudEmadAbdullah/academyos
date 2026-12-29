"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  Entitlement,
  EntitlementScope,
  JoinCode,
  StudentCourseProgress,
  StudentGroup,
} from "@/lib/types/platforms";

import STUDENT_GROUPS from "../_graphql/queries/student-groups";
import STUDENT_GROUP from "../_graphql/queries/student-group";
import STUDENT_ACCESS from "../_graphql/queries/student-access";
import STUDENT_PROGRESS from "../_graphql/queries/student-progress";
import SAVE_STUDENT_GROUP from "../_graphql/mutations/save-student-group";
import DELETE_STUDENT_GROUP from "../_graphql/mutations/delete-student-group";
import SET_GROUP_MEMBERS from "../_graphql/mutations/set-group-members";
import MOVE_GROUP_MEMBERS from "../_graphql/mutations/move-group-members";
import GRANT_ACCESS from "../_graphql/mutations/grant-access";
import REVOKE_ACCESS from "../_graphql/mutations/revoke-access";
import CREATE_JOIN_CODE from "../_graphql/mutations/create-join-code";
import DISABLE_JOIN_CODE from "../_graphql/mutations/disable-join-code";

export type GrantInput = {
  student?: string;
  group?: string;
  scope: EntitlementScope;
  course?: string;
  endsAt?: string | null;
};

export function useStudentGroups() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["student-groups", subdomain],
    queryFn: () =>
      fetchQuery<{ studentGroups: { groups: StudentGroup[] } }>({ query: STUDENT_GROUPS }).then(
        (data) => data.studentGroups.groups,
      ),
  });
}

export function useStudentGroup(groupId: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["student-group", subdomain, groupId],
    queryFn: () =>
      fetchQuery<{
        studentGroup: { group: StudentGroup; grants: Entitlement[]; codes: JoinCode[] };
      }>({ query: STUDENT_GROUP, variables: { group: groupId } }).then((data) => data.studentGroup),
  });
}

export type MembershipPeriod = {
  group: string;
  groupName: string | null;
  startsAt: string;
  endsAt: string | null;
  source: string;
  endReason: string | null;
};

export function useStudentAccess(studentId: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["student-access", subdomain, studentId],
    enabled: Boolean(studentId),
    queryFn: () =>
      fetchQuery<{ studentAccess: { groups: StudentGroup[]; grants: Entitlement[]; memberships: MembershipPeriod[] } }>({
        query: STUDENT_ACCESS,
        variables: { student: studentId },
      }).then((data) => data.studentAccess),
  });
}

function useAccessMutation<V>(run: (variables: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: run,
    onSuccess: () =>
      Promise.all(
        ["student-groups", "student-group", "student-access", "platform-students"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key, subdomain] }),
        ),
      ),
  });
}

export function useAccessActions() {
  const fetchQuery = useFetch();
  const call = (query: string) => (variables: Record<string, unknown>) => fetchQuery({ query, variables });

  return {
    saveGroup: useAccessMutation<{ group?: string; name?: string; color?: string | null }>((input) =>
      call(SAVE_STUDENT_GROUP)({ input }),
    ),
    deleteGroup: useAccessMutation<string>((group) => call(DELETE_STUDENT_GROUP)({ group })),
    setMembers: useAccessMutation<{ group: string; students: string[]; member: boolean }>((input) =>
      call(SET_GROUP_MEMBERS)({ input }),
    ),
    move: useAccessMutation<{ students: string[]; from: string; to: string }>((variables) => call(MOVE_GROUP_MEMBERS)(variables)),
    grant: useAccessMutation<GrantInput>((input) => call(GRANT_ACCESS)({ input })),
    revoke: useAccessMutation<string>((entitlement) => call(REVOKE_ACCESS)({ entitlement })),
    createCode: useAccessMutation<{ group: string; maxUses: number; expiresAt: string }>((input) =>
      call(CREATE_JOIN_CODE)({ input }),
    ),
    disableCode: useAccessMutation<string>((code) => call(DISABLE_JOIN_CODE)({ code })),
  };
}

export const endOfDay = (date: string): string => new Date(`${date}T23:59:59`).toISOString();

export function useStudentProgress(studentId: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["student-progress", subdomain, studentId],
    enabled: Boolean(studentId),
    queryFn: () =>
      fetchQuery<{ platformStudentProgress: { courses: StudentCourseProgress[] } }>({
        query: STUDENT_PROGRESS,
        variables: { student: studentId },
      }).then((data) => data.platformStudentProgress.courses),
  });
}
