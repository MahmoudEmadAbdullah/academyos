"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  Course,
  CourseAccess,
  CourseItemType,
  CourseOutline,
  Lesson,
  LessonKind,
} from "@/lib/types/platforms";

import PLATFORM_COURSE from "../../_graphql/queries/platform-course";
import UPDATE_COURSE from "../../_graphql/mutations/update-course";
import PUBLISH_COURSE from "../../_graphql/mutations/publish-course";
import DELETE_COURSE from "../../_graphql/mutations/delete-course";
import CREATE_COURSE_SECTION from "../../_graphql/mutations/create-course-section";
import RENAME_COURSE_SECTION from "../../_graphql/mutations/rename-course-section";
import DELETE_COURSE_SECTION from "../../_graphql/mutations/delete-course-section";
import CREATE_LESSON from "../../_graphql/mutations/create-lesson";
import UPDATE_LESSON from "../../_graphql/mutations/update-lesson";
import DELETE_LESSON from "../../_graphql/mutations/delete-lesson";
import MOVE_COURSE_ITEM from "../../_graphql/mutations/move-course-item";
import REORDER_COURSE_ITEMS from "../../_graphql/mutations/reorder-course-items";

export type CourseItemRef = { type: CourseItemType; id: string };

export type CourseUpdate = {
  title?: string;
  slug?: string;
  description?: string | null;
  cover?: string | null;
  access?: CourseAccess | null;
  certificate?: boolean;
};

export type CheckpointInput = {
  id?: string;
  atSec: number;
  question: string;
  options: string[];
  correct: number;
};

export type LessonUpdate = {
  title?: string;
  body?: string | null;
  media?: string | null;
  attachments?: string[];
  preview?: boolean;
  checkpoints?: CheckpointInput[];
};

export function useCourseEditor(courseId: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  const key = ["platform-course", subdomain, courseId];

  const outline = useQuery({
    queryKey: key,
    queryFn: () =>
      fetchQuery<{ platformCourse: CourseOutline }>({
        query: PLATFORM_COURSE,
        variables: { course: courseId },
      }).then((data) => data.platformCourse),
  });

  const invalidateList = () =>
    queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });

  const replaceOutline = (next: CourseOutline) => {
    queryClient.setQueryData(key, next);
    invalidateList();
  };

  const replaceCourse = (course: Course) => {
    queryClient.setQueryData<CourseOutline>(key, (current) => (current ? { ...current, course } : current));
    invalidateList();
  };

  const replaceLesson = (lesson: Lesson) => {
    queryClient.setQueryData<CourseOutline>(key, (current) =>
      current
        ? { ...current, lessons: current.lessons.map((row) => (row._id === lesson._id ? lesson : row)) }
        : current,
    );
    invalidateList();
  };

  const updateCourse = useMutation({
    mutationFn: (input: CourseUpdate) =>
      fetchQuery<{ updateCourse: { course: Course } }>({
        query: UPDATE_COURSE,
        variables: { input: { course: courseId, ...input } },
      }).then((data) => data.updateCourse.course),
    onSuccess: replaceCourse,
  });

  const publishCourse = useMutation({
    mutationFn: (publish: boolean) =>
      fetchQuery<{ publishCourse: { course: Course } }>({
        query: PUBLISH_COURSE,
        variables: { course: courseId, publish },
      }).then((data) => data.publishCourse.course),
    onSuccess: replaceCourse,
  });

  const deleteCourse = useMutation({
    mutationFn: () => fetchQuery({ query: DELETE_COURSE, variables: { course: courseId } }),
    onSuccess: invalidateList,
  });

  const updateLesson = useMutation({
    mutationFn: ({ lesson, ...input }: LessonUpdate & { lesson: string }) =>
      fetchQuery<{ updateLesson: { lesson: Lesson } }>({
        query: UPDATE_LESSON,
        variables: { input: { lesson, ...input } },
      }).then((data) => data.updateLesson.lesson),
    onSuccess: replaceLesson,
  });

  const createSection = useTreeMutation<{
    input: { course: string; title: string; parent?: string };
  }>(CREATE_COURSE_SECTION, "createCourseSection", replaceOutline);

  const renameSection = useTreeMutation<{ section: string; title: string }>(
    RENAME_COURSE_SECTION,
    "renameCourseSection",
    replaceOutline,
  );

  const deleteSection = useTreeMutation<{ section: string }>(
    DELETE_COURSE_SECTION,
    "deleteCourseSection",
    replaceOutline,
  );

  const createLesson = useTreeMutation<{
    input: { course: string; title: string; kind: LessonKind; section?: string };
  }>(CREATE_LESSON, "createLesson", replaceOutline);

  const deleteLesson = useTreeMutation<{ lesson: string }>(
    DELETE_LESSON,
    "deleteLesson",
    replaceOutline,
  );

  const moveItem = useTreeMutation<{
    input: { item: CourseItemRef; target: string | null };
  }>(MOVE_COURSE_ITEM, "moveCourseItem", replaceOutline);

  const reorderItems = useTreeMutation<{
    input: { course: string; parent: string | null; items: CourseItemRef[] };
  }>(REORDER_COURSE_ITEMS, "reorderCourseItems", replaceOutline);

  return {
    outline,
    updateCourse,
    publishCourse,
    deleteCourse,
    updateLesson,
    createSection,
    renameSection,
    deleteSection,
    createLesson,
    deleteLesson,
    moveItem,
    reorderItems,
  };
}

function useTreeMutation<V>(query: string, field: string, onSuccess: (outline: CourseOutline) => void) {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (variables: V) =>
      fetchQuery<Record<string, CourseOutline>>({
        query,
        variables: variables as Record<string, unknown>,
      }).then((data) => data[field]),
    onSuccess,
  });
}
