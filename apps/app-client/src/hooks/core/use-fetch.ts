"use client";

import { useCallback } from "react";

import { authedRequest, publicRequest } from "@/lib/apis/graphql-client";

type FetchOptions = {
  query: string;
  variables?: Record<string, unknown>;
  anonymous?: boolean;
  platformTheme?: string | null;
  signal?: AbortSignal;
};

export type FetchFn = <T>(options: FetchOptions) => Promise<T>;

export function useFetch(): FetchFn {
  return useCallback(
    <T,>({ query, variables, anonymous, platformTheme, signal }: FetchOptions) =>
      anonymous
        ? publicRequest<T>(query, variables, signal)
        : authedRequest<T>(query, variables, { signal, platformTheme }),
    [],
  );
}
