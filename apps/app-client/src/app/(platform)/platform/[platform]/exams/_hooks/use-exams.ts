"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import GENERATE_EXAM_FORMS from "../_graphql/mutations/generate-exam-forms";
import RUN_EXAM_AI_GRADING from "../_graphql/mutations/run-exam-ai-grading";
import EXAM from "../_graphql/queries/exam";
import EXAM_AI_GRADING_PLAN from "../_graphql/queries/exam-ai-grading-plan";
import EXAM_ATTEMPT from "../_graphql/queries/exam-attempt";
import EXAM_ATTEMPTS from "../_graphql/queries/exam-attempts";
import EXAM_GRADING_ANSWERS from "../_graphql/queries/exam-grading-answers";
import EXAM_GRADING_QUEUE from "../_graphql/queries/exam-grading-queue";
import EXAM_STATS from "../_graphql/queries/exam-stats";
import EXAMS from "../_graphql/queries/exams";
import type {
  AttemptRow,
  Difficulty,
  Exam,
  ExamForm,
  GradedAnswer,
  Paged,
  Question,
  QuestionType,
  VoidPolicy,
} from "./types";
import type { EnumKey, ExamFollowUpReason } from "@academyos/enums";

export function useExams() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exams", subdomain],
    queryFn: () => fetchQuery<{ exams: { data: Exam[] } }>({ query: EXAMS }).then((data) => data.exams.data),
  });
}

export function useExam(exam: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "detail"],
    queryFn: () =>
      fetchQuery<{ exam: { data: { exam: Exam; forms: ExamForm[] } } }>({ query: EXAM, variables: { exam } }).then(
        (data) => data.exam.data,
      ),
  });
}

export type Shortage = { type: QuestionType; difficulty: Difficulty | null; bank: string | null; count: number; available: number };

export function useGenerateForms(exam: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: () =>
      fetchQuery<{ generateExamForms: { success: boolean; forms: number; overlap: number; shortages: Shortage[] } }>({
        query: GENERATE_EXAM_FORMS,
        variables: { exam },
      }).then((data) => data.generateExamForms),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["exam", subdomain] }),
  });
}

export function useExamAttempts(exam: string, page: number) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "attempts", page],
    queryFn: () =>
      fetchQuery<{ examAttempts: Paged<AttemptRow> }>({
        query: EXAM_ATTEMPTS,
        variables: { input: { exam, page, limit: 20 } },
      }).then((data) => data.examAttempts),
    placeholderData: (previous) => previous,
  });
}

export type AttemptPaper = { attempt: AttemptRow; questions: Question[]; answers: GradedAnswer[] };

export function useExamAttempt(exam: string, attempt: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "paper", attempt],
    queryFn: () =>
      fetchQuery<{ examAttempt: { data: AttemptPaper } }>({ query: EXAM_ATTEMPT, variables: { exam, attempt } }).then(
        (data) => data.examAttempt.data,
      ),
    enabled: Boolean(attempt),
  });
}

export type ExamStats = {
  tags: { tag: string; questions: number; graded: number; successRate: number | null }[];
  followUp: { platformAccount: string; name: string | null; ratio: number; previous: number | null; reasons: (EnumKey<typeof ExamFollowUpReason>)[] }[];
  graded: number;
  pending: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  distribution: number[];
  forms: { index: number; attempts: number; average: number | null; smallSample: boolean }[];
  questions: {
    source: string;
    text: string;
    type: QuestionType;
    difficulty: Difficulty;
    score: number;
    graded: number;
    successRate: number | null;
    voided: VoidPolicy | null;
    wrong: number;
    commonMistake: { text: string | null; boolean: boolean | null; count: number } | null;
  }[];
};

export function useExamStats(exam: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "stats"],
    queryFn: () =>
      fetchQuery<{ examStats: { data: ExamStats } }>({ query: EXAM_STATS, variables: { exam } }).then(
        (data) => data.examStats.data,
      ),
  });
}

export type EssayQueueRow = { source: string; answers: number; ungraded: number; review: number; question: Question };

export function useGradingQueue(exam: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "queue"],
    queryFn: () =>
      fetchQuery<{ examGradingQueue: { data: EssayQueueRow[] } }>({
        query: EXAM_GRADING_QUEUE,
        variables: { exam },
      }).then((data) => data.examGradingQueue.data),
  });
}

export type GradingAnswerRow = { attempt: string; name: string | null; answer: GradedAnswer };

export function useGradingAnswers(exam: string, source: string | null, page: number, all: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "answers", source, page, all],
    queryFn: () =>
      fetchQuery<{ examGradingAnswers: Paged<GradingAnswerRow> & { question: Question } }>({
        query: EXAM_GRADING_ANSWERS,
        variables: { input: { exam, source, page, limit: 10, all } },
      }).then((data) => data.examGradingAnswers),
    placeholderData: (previous) => previous,
    enabled: Boolean(source),
  });
}

export type AiGradingPlan = { pending: number; unique: number; calls: number; remaining: number; overCap: number };

export function useAiGradingPlan(exam: string, enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["exam", subdomain, exam, "ai-plan"],
    queryFn: () =>
      fetchQuery<{ examAiGradingPlan: { data: AiGradingPlan } }>({
        query: EXAM_AI_GRADING_PLAN,
        variables: { exam },
      }).then((data) => data.examAiGradingPlan.data),
    enabled,
  });
}

export function useRunAiGrading(exam: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: () =>
      fetchQuery<{ runExamAiGrading: { data: AiGradingPlan } }>({ query: RUN_EXAM_AI_GRADING, variables: { exam } }).then(
        (data) => data.runExamAiGrading.data,
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["exam", subdomain] }),
  });
}
