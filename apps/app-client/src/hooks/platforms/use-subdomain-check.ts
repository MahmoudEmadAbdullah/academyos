"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { SubdomainCheck } from "@/lib/types/platforms";

const CHECK_SUBDOMAIN = `
  query CheckSubdomain($subdomain: String!) {
    checkSubdomain(subdomain: $subdomain) {
      success
      message
      subdomain
      available
    }
  }
`;

export function useSubdomainCheck(subdomain: string, enabled: boolean) {
  const fetchQuery = useFetch();
  const [debounced, setDebounced] = useState(subdomain);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(subdomain), 500);
    return () => clearTimeout(timer);
  }, [subdomain]);

  const query = useQuery({
    queryKey: ["subdomain", debounced],
    queryFn: () =>
      fetchQuery<{ checkSubdomain: SubdomainCheck }>({
        query: CHECK_SUBDOMAIN,
        variables: { subdomain: debounced },
        anonymous: true,
      }).then((data) => data.checkSubdomain),
    enabled: enabled && debounced.length >= 3,
    retry: false,
    staleTime: 30_000,
  });

  return {
    ...query,
    isStale: debounced !== subdomain,
  };
}
