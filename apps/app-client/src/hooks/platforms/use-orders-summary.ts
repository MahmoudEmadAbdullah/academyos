"use client";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useShellQuery } from "@/hooks/core/use-shell-query";
import { shellQueries } from "@/lib/queries/shell-queries";

export function useOrdersSummary() {
  const { subdomain, can } = usePlatform();
  return useShellQuery(shellQueries.ordersSummary(subdomain), { enabled: can("PLATFORM_PAYMENTS_READ"), refetchInterval: 60_000 });
}
