"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PlatformAccountStatus, PlatformStudent } from "@/lib/types/platforms";

import PLATFORM_STUDENTS from "../_graphql/queries/platform-students";
import SET_STUDENT_STATUS from "../_graphql/mutations/set-student-status";

type StudentsPage = {
  data: PlatformStudent[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

type StudentsParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: PlatformAccountStatus;
  group?: string;
};

export function usePlatformStudents(params: StudentsParams) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: [
      "platform-students",
      subdomain,
      params.page,
      params.limit,
      params.status,
      params.search,
      params.group,
    ],
    queryFn: () =>
      fetchQuery<{ platformStudents: StudentsPage }>({
        query: PLATFORM_STUDENTS,
        variables: {
          input: {
            page: params.page ?? 1,
            limit: params.limit ?? 24,
            search: params.search,
            status: params.status,
            group: params.group,
          },
        },
      }).then((data) => data.platformStudents),
    placeholderData: (previous) => previous,
  });
}

export function useSetStudentStatus() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (input: { student: string; status: PlatformAccountStatus }) =>
      fetchQuery({ query: SET_STUDENT_STATUS, variables: { input } }),

    onMutate: async ({ student, status }) => {
      const key = ["platform-students", subdomain];
      await queryClient.cancelQueries({ queryKey: key });

      const snapshot = queryClient.getQueriesData<StudentsPage>({ queryKey: key });

      queryClient.setQueriesData<StudentsPage>({ queryKey: key }, (page) =>
        page
          ? {
              ...page,
              data: page.data.map((row) =>
                row._id === student ? { ...row, status } : row,
              ),
            }
          : page,
      );

      return { snapshot };
    },

    onError: (_error, _input, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },

    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["platform-students", subdomain] }),
  });
}
