"use client";

import { useState } from "react";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/apis/graphql-client";
import { isTerminalAuthError } from "@/lib/utils/auth-errors";
import { NAV_COUNTS_KEY } from "@/lib/queries/shell-queries";

function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    mutationCache: new MutationCache({
      onSuccess: () => {
        void client.invalidateQueries({ queryKey: [NAV_COUNTS_KEY] });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          !(error instanceof ApiError && isTerminalAuthError(error.code)) &&
          failureCount < 1,
      },
      mutations: { retry: 0 },
    },
  });
  return client;
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(createQueryClient);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
