"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import PLATFORM_INSTRUCTORS from "../_graphql/queries/platform-instructors";
import SAVE_INSTRUCTOR from "../_graphql/mutations/save-instructor";
import DELETE_INSTRUCTOR from "../_graphql/mutations/delete-instructor";
import REORDER_INSTRUCTORS from "../_graphql/mutations/reorder-instructors";
import SET_COURSE_INSTRUCTORS from "../_graphql/mutations/set-course-instructors";
import ADD_TEACHER from "../_graphql/mutations/add-teacher";
import RENEW_TEACHER_CODE from "../_graphql/mutations/renew-teacher-code";

export { INSTRUCTOR_LIMITS } from "@academyos/constants";

export type Instructor = {
  _id: string;
  scid: string;
  slug: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo: string | null;
  photoUrl: string | null;
  subjects: string[];
  visible: boolean;
  position: number;
  courses: number;
  publishedCourses: number;
  hasAccount: boolean;
};

export type SaveInstructorInput = {
  id?: string;
  name: string;
  slug?: string | null;
  title: string | null;
  bio: string | null;
  photo: string | null;
  subjects: string[];
  visible: boolean;
};

export function useInstructors() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-instructors", subdomain],
    queryFn: () =>
      fetchQuery<{ platformInstructors: { instructors: Instructor[] } }>({ query: PLATFORM_INSTRUCTORS }).then(
        (data) => data.platformInstructors.instructors,
      ),
  });
}

export function useInstructorActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["platform-instructors", subdomain] });
    queryClient.invalidateQueries({ queryKey: ["picker-instructors", subdomain] });
  };

  return {
    save: useMutation({
      mutationFn: (input: SaveInstructorInput) => fetchQuery({ query: SAVE_INSTRUCTOR, variables: { input } }),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: DELETE_INSTRUCTOR, variables: { id } }),
      onSuccess: () => {
        onSuccess();
        queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });
      },
    }),
    reorder: useMutation({
      mutationFn: (ids: string[]) => fetchQuery({ query: REORDER_INSTRUCTORS, variables: { ids } }),
      onSuccess,
    }),
  };
}

export function useSetCourseInstructors(courseId: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (instructors: string[]) =>
      fetchQuery<{ setCourseInstructors: { instructors: string[] } }>({
        query: SET_COURSE_INSTRUCTORS,
        variables: { course: courseId, instructors },
      }).then((data) => data.setCourseInstructors.instructors),
    onSuccess: (instructors) => {
      queryClient.setQueryData<{ course: { instructors?: string[] } } | undefined>(
        ["platform-course", subdomain, courseId],
        (current) => (current ? { ...current, course: { ...current.course, instructors } } : current),
      );
      queryClient.invalidateQueries({ queryKey: ["platform-instructors", subdomain] });
      queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });
    },
  });
}

export type TeacherCode = { code: string; identifier: string; expiresAt: string };

export type AddTeacherInput = { name: string; identifier: string; role: string; instructor: string };

export function useTeacherAccounts() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () =>
    Promise.all(
      [["platform-instructors", subdomain], ["team-invitations", subdomain], ["team-members", subdomain]].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
  type Raw = { code: string; invitation: { identifier: string; expiresAt: string } };
  const toCode = (data: Raw): TeacherCode => ({ code: data.code, identifier: data.invitation.identifier, expiresAt: data.invitation.expiresAt });

  return {
    add: useMutation({
      mutationFn: (input: AddTeacherInput) =>
        fetchQuery<{ addTeacher: Raw }>({ query: ADD_TEACHER, variables: { input } }).then((data) => toCode(data.addTeacher)),
      onSuccess: refresh,
    }),
    renew: useMutation({
      mutationFn: (invitation: string) =>
        fetchQuery<{ renewTeacherCode: Raw }>({ query: RENEW_TEACHER_CODE, variables: { invitation } }).then((data) =>
          toCode(data.renewTeacherCode),
        ),
      onSuccess: refresh,
    }),
  };
}
