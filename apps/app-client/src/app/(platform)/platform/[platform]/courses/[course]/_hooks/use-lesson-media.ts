"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import LESSON_MEDIA from "../../_graphql/queries/lesson-media";
import type { EnumKey, StreamStatus } from "@academyos/enums";

export type LessonMedia = {
  _id: string;
  file: string;
  kind: string;
  sizeInBytes: number;
  stream: { status: EnumKey<typeof StreamStatus>; durationSec: number | null; heights: number[]; error: string | null } | null;
};

const POLL_MS = 4000;

export function useLessonMedia(mediaId: string | null | undefined) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["lesson-media", subdomain, mediaId],
    enabled: Boolean(mediaId),
    queryFn: () =>
      fetchQuery<{ media: { media: LessonMedia } }>({ query: LESSON_MEDIA, variables: { id: mediaId } }).then(
        (data) => data.media.media,
      ),
    refetchInterval: (query) => (query.state.data?.stream?.status === "PROCESSING" ? POLL_MS : false),
  });
}
