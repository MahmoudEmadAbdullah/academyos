"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import COURSE_CURRICULUM from "../_graphql/queries/course-curriculum";
import QUESTION_BANK_FOLDERS from "../_graphql/queries/question-bank-folders";
import type { BankFolder } from "./types";

export function useBankFolders() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["question-banks", subdomain, "folders"],
    queryFn: () =>
      fetchQuery<{ questionBankFolders: { data: BankFolder[] } }>({ query: QUESTION_BANK_FOLDERS }).then((data) => data.questionBankFolders.data),
  });
}

export type CurriculumLesson = { _id: string; title: string; number: number };
export type CurriculumUnit = { _id: string | null; title: string | null; lessons: CurriculumLesson[] };

type Raw = {
  sections: { _id: string; parent: string | null; title: string; position: number }[];
  lessons: { _id: string; section: string | null; title: string; position: number }[];
};

export function useCurriculum(course: string | null | undefined) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  const query = useQuery({
    queryKey: ["exam", subdomain, "curriculum", course ?? null],
    enabled: Boolean(course),
    staleTime: 60_000,
    queryFn: () =>
      fetchQuery<{ assessmentCurriculum: Raw }>({ query: COURSE_CURRICULUM, variables: { course } }).then((data) => data.assessmentCurriculum),
  });

  const units = useMemo<CurriculumUnit[]>(() => {
    const raw = query.data;
    if (!raw) return [];
    const byPosition = <T extends { position: number }>(items: T[]) => [...items].sort((a, b) => a.position - b.position);
    const title = new Map(raw.sections.map((section) => [section._id, section.title]));
    const ordered: { _id: string | null; title: string | null }[] = [];
    const walk = (parent: string | null) => {
      for (const section of byPosition(raw.sections.filter((item) => (item.parent ?? null) === parent))) {
        ordered.push({ _id: section._id, title: section.parent ? `${title.get(section.parent) ?? ""} › ${section.title}` : section.title });
        walk(section._id);
      }
    };
    ordered.push({ _id: null, title: null });
    walk(null);

    let number = 0;
    return ordered
      .map((unit) => ({
        ...unit,
        lessons: byPosition(raw.lessons.filter((lesson) => (lesson.section ?? null) === unit._id)).map((lesson) => ({
          _id: lesson._id,
          title: lesson.title,
          number: ++number,
        })),
      }))
      .filter((unit) => unit.lessons.length > 0);
  }, [query.data]);

  return { ...query, units };
}
