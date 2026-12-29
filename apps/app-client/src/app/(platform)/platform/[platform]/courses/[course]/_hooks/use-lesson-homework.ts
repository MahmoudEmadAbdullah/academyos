"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

const LESSON_HOMEWORK = `
  query LessonHomework($lesson: ID) {
    exams(lesson: $lesson) {
      data { _id title status opensAt closesAt counts { questions submitted graded } }
    }
  }
`;

const LESSON_FOLLOW_UP = `
  query LessonFollowUp($lesson: ID!) {
    lessonFollowUp(lesson: $lesson) {
      homework { _id title status opensAt closesAt }
      rows { student name opened coverage completed lastSeenAt homeworkState submission { status score maxScore submittedAt } }
    }
  }
`;

export type LessonHomeworkExam = {
  _id: string;
  title: string;
  status: "DRAFT" | "SCHEDULED" | "OPEN" | "CLOSED";
  opensAt: string | null;
  closesAt: string | null;
  counts: { questions: number; submitted: number; graded: number };
};

export type HomeworkState = "none" | "not_started" | "in_progress" | "submitted" | "graded" | "missed";

export type FollowUpRow = {
  student: string;
  name: string;
  opened: boolean;
  coverage: number | null;
  completed: boolean;
  lastSeenAt: string | null;
  homeworkState: HomeworkState;
  submission: { status: string; score: number | null; maxScore: number | null; submittedAt: string | null } | null;
};

export function useLessonHomework(lessonId: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["exams", subdomain, "lesson", lessonId],
    queryFn: () =>
      fetchQuery<{ exams: { data: LessonHomeworkExam[] } }>({ query: LESSON_HOMEWORK, variables: { lesson: lessonId } }).then(
        (data) => data.exams.data,
      ),
  });
}

export function useLessonFollowUp(lessonId: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["lesson-follow-up", subdomain, lessonId],
    queryFn: () =>
      fetchQuery<{ lessonFollowUp: { homework: Omit<LessonHomeworkExam, "counts"> | null; rows: FollowUpRow[] } }>({
        query: LESSON_FOLLOW_UP,
        variables: { lesson: lessonId },
      }).then((data) => data.lessonFollowUp),
  });
}
