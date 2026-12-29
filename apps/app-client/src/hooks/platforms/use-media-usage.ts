"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { MediaUsage } from "@/lib/types/platforms";

const MEDIA_USAGE = `
  query PlatformMediaUsage {
    platformMediaUsage {
      success
      message
      usage { files usedBytes quotaBytes uploadsEnabled }
    }
  }
`;

export function useMediaUsage() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["media-usage", subdomain],
    queryFn: () =>
      fetchQuery<{ platformMediaUsage: { usage: MediaUsage } }>({
        query: MEDIA_USAGE,
      }).then((data) => data.platformMediaUsage.usage),
  });
}

export function useUploadsEnabled(): boolean {
  const usage = useMediaUsage();
  return usage.data?.uploadsEnabled !== false;
}
