"use client";

import { useQuery } from "@tanstack/react-query";

import type { ShellQuery } from "@/lib/queries/shell-queries";

import { useFetch } from "./use-fetch";

export function useShellQuery<T>(query: ShellQuery<T>, options: { enabled?: boolean; refetchInterval?: number; staleTime?: number } = {}) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: query.queryKey,
    queryFn: () => fetchQuery<never>({ query: query.document }).then(query.select),
    ...options,
  });
}
