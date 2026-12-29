"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { CheckpointStudentRow } from "@/lib/types/platforms";

import LESSON_CHECKPOINT_ANSWERS from "../../_graphql/queries/lesson-checkpoint-answers";

export function useCheckpointAnswers(lessonId: string, enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["lesson-checkpoint-answers", subdomain, lessonId],
    enabled,
    staleTime: 0,
    queryFn: () =>
      fetchQuery<{ lessonCheckpointAnswers: { students: CheckpointStudentRow[] } }>({
        query: LESSON_CHECKPOINT_ANSWERS,
        variables: { lesson: lessonId },
      }).then((data) => data.lessonCheckpointAnswers.students),
  });
}
