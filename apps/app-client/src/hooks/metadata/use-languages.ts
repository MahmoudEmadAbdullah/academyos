"use client";

import { useQuery } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { Language } from "@/lib/types/platforms";

const LANGUAGES = `
  query Languages {
    languages {
      success
      message
      data { _id code title nativeName rtl active displayOrder }
    }
  }
`;

export function useLanguages() {
  const fetchQuery = useFetch();

  return useQuery({
    queryKey: ["languages"],
    queryFn: () =>
      fetchQuery<{ languages: { data: Language[] } }>({
        query: LANGUAGES,
        anonymous: true,
      }).then((data) => data.languages.data),
    staleTime: 60 * 60 * 1000,
  });
}
