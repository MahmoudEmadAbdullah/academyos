"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  MediaUploadTicket,
  Platform,
  PlatformLanguage,
  UpdatePlatformInput,
} from "@/lib/types/platforms";
import { readMediaMetadata } from "@/lib/utils/media-metadata";

import CONFIRM_MEDIA_UPLOAD from "../../media/_graphql/mutations/confirm-media-upload";
import CREATE_MEDIA_UPLOAD from "../../media/_graphql/mutations/create-media-upload";
import ADD_LANGUAGE from "../_graphql/mutations/add-language";
import REMOVE_LANGUAGE from "../_graphql/mutations/remove-language";
import SET_DEFAULT_LANGUAGE from "../_graphql/mutations/set-default-language";
import TOGGLE_LANGUAGE from "../_graphql/mutations/toggle-language";
import UPDATE_LOGO from "../_graphql/mutations/update-logo";
import UPDATE_PLATFORM from "../_graphql/mutations/update-platform";
import UPDATE_SUBDOMAIN from "../_graphql/mutations/update-subdomain";
import PLATFORM_LANGUAGES from "../_graphql/queries/platform-languages";

type PlatformResult = { success: boolean; message: string; platform: Platform };

export function useUpdatePlatform() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: UpdatePlatformInput) =>
      fetchQuery<{ updatePlatform: PlatformResult }>({
        query: UPDATE_PLATFORM,
        variables: { input },
      }).then((data) => data.updatePlatform),
  });
}

export function useUpdateSubdomain() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (subdomain: string) =>
      fetchQuery<{ updatePlatformSubdomain: PlatformResult }>({
        query: UPDATE_SUBDOMAIN,
        variables: { subdomain },
      }).then((data) => data.updatePlatformSubdomain),
  });
}

export function usePlatformLanguages() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-languages", subdomain],
    queryFn: () =>
      fetchQuery<{ platformLanguages: { data: PlatformLanguage[] } }>({
        query: PLATFORM_LANGUAGES,
      }).then((data) => data.platformLanguages.data),
  });
}

export function useAddPlatformLanguage() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: { language: string; isDefault?: boolean }) =>
      fetchQuery({ query: ADD_LANGUAGE, variables: { input } }),
  });
}

export function useTogglePlatformLanguage() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: { platformLanguage: string; published: boolean }) =>
      fetchQuery({ query: TOGGLE_LANGUAGE, variables: { input } }),
  });
}

export function useSetDefaultLanguage() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery({
        query: SET_DEFAULT_LANGUAGE,
        variables: { id },
      }),
  });
}

export function useRemovePlatformLanguage() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (id: string) => fetchQuery({ query: REMOVE_LANGUAGE, variables: { id } }),
  });
}

export function useUploadLogo() {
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
      await fetchQuery({
        query: CONFIRM_MEDIA_UPLOAD,
        variables: { input: { media: ticket.media._id, ...dimensions } },
      });

      return fetchQuery<{ updatePlatformLogo: PlatformResult }>({
        query: UPDATE_LOGO,
        variables: { media: ticket.media._id },
      }).then((data) => data.updatePlatformLogo);
    },
  });
}
