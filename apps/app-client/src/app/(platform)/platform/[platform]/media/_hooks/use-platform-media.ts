"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { Media, MediaKind, MediaUploadTicket } from "@/lib/types/platforms";
import { readMediaMetadata } from "@/lib/utils/media-metadata";

export { useMediaUsage, useUploadsEnabled } from "@/hooks/platforms/use-media-usage";

import CONFIRM_MEDIA_UPLOAD from "../_graphql/mutations/confirm-media-upload";
import CREATE_MEDIA_UPLOAD from "../_graphql/mutations/create-media-upload";
import DELETE_MEDIA from "../_graphql/mutations/delete-media";
import UPDATE_MEDIA from "../_graphql/mutations/update-media";
import PLATFORM_MEDIA from "../_graphql/queries/platform-media";

type MediaParams = {
  page?: number;
  limit?: number;
  kind?: MediaKind;
  search?: string;
};

type MediaPage = {
  data: Media[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export function usePlatformMedia(params: MediaParams) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-media", subdomain, params],
    queryFn: () =>
      fetchQuery<{ platformMedia: MediaPage }>({
        query: PLATFORM_MEDIA,
        variables: {
          input: {
            page: params.page ?? 1,
            limit: params.limit ?? 24,
            kind: params.kind,
            search: params.search,
            sort: "-createdAt",
          },
        },
      }).then((data) => data.platformMedia),
    placeholderData: (previous) => previous,
  });
}

export function useUpdateMedia() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: {
      media: string;
      title?: string;
      alt?: string;
      description?: string;
    }) => fetchQuery({ query: UPDATE_MEDIA, variables: { input } }),
  });
}

export function useDeleteMedia() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (id: string) => fetchQuery({ query: DELETE_MEDIA, variables: { id } }),
  });
}

export function useUploadMedia() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: async (file: File) => {
      const ticket = await fetchQuery<{
        createMediaUpload: MediaUploadTicket;
      }>({
        query: CREATE_MEDIA_UPLOAD,
        variables: {
          input: {
            filename: file.name,
            mimetype: file.type,
            sizeInBytes: file.size,
          },
        },
      }).then((data) => data.createMediaUpload);

      const uploaded = await fetch(ticket.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!uploaded.ok) throw new Error(`UPLOAD_FAILED_${uploaded.status}`);

      const dimensions = await readMediaMetadata(file);
      return fetchQuery<{ confirmMediaUpload: { media: Media } }>({
        query: CONFIRM_MEDIA_UPLOAD,
        variables: { input: { media: ticket.media._id, ...dimensions } },
      }).then((data) => data.confirmMediaUpload);
    },
  });
}
