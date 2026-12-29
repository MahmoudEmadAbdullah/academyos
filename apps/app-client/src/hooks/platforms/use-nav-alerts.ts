"use client";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useShellQuery } from "@/hooks/core/use-shell-query";
import { shellQueries } from "@/lib/queries/shell-queries";

export function useNavCounts() {
  const { subdomain } = usePlatform();
  return useShellQuery(shellQueries.navCounts(subdomain), { refetchInterval: 120_000 });
}
