"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

type ActionResult = { success: boolean; message: string; id?: string | null };

export function useExamAction<TVariables extends Record<string, unknown>>(
  document: string,
  invalidate: string[] = ["exam", "exams"],
) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (variables: TVariables) =>
      fetchQuery<Record<string, ActionResult>>({ query: document, variables }).then((data) => Object.values(data)[0]),
    onSuccess: () =>
      Promise.all(invalidate.map((key) => queryClient.invalidateQueries({ queryKey: [key, subdomain] }))),
  });
}
