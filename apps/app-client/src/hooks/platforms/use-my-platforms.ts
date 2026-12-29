"use client";

import { useQuery } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import { PLATFORM_FIELDS, PLATFORM_LIST_SUMMARY } from "@/lib/graphql/platform-fields";
import type { Platform } from "@/lib/types/platforms";

const MY_PLATFORMS = `
  query MyPlatforms {
    myPlatforms {
      success
      message
      data { ${PLATFORM_FIELDS} ${PLATFORM_LIST_SUMMARY} }
    }
  }
`;

export const PLATFORMS_KEY = ["platforms"] as const;

export function useMyPlatforms({ enabled = true }: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();

  return useQuery({
    queryKey: PLATFORMS_KEY,
    queryFn: () =>
      fetchQuery<{ myPlatforms: { data: Platform[] } }>({
        query: MY_PLATFORMS,
      }).then((data) => data.myPlatforms.data),
    enabled,
  });
}
