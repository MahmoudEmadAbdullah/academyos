"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import LESSON_HEATMAP from "../_graphql/queries/lesson-heatmap";

export type HeatInsight = { atSec: number; students: number };

export type LessonHeatmap = {
  lesson: { _id: string; title: string };
  durationSec: number;
  viewers: number;
  completed: number;
  averagePercent: number;
  endPercent: number;
  sampled: boolean;
  buckets: { atSec: number; viewers: number; stopped: number; replays: number }[];
  biggestDrop: HeatInsight | null;
  skipped: HeatInsight | null;
  mostReplayed: { atSec: number; times: number; students: number } | null;
  tracked: number;
  checkpoints: { atSec: number; question: string }[];
};

export function useLessonHeatmap(lesson: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["lesson-heatmap", subdomain, lesson],
    enabled: Boolean(lesson),
    queryFn: () =>
      fetchQuery<{ lessonHeatmap: { data: LessonHeatmap } }>({ query: LESSON_HEATMAP, variables: { lesson } }).then(
        (data) => data.lessonHeatmap.data,
      ),
    staleTime: 60_000,
  });
}
