"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { CreatePlatformInput, Platform } from "@/lib/types/platforms";

import { PLATFORMS_KEY } from "@/hooks/platforms/use-my-platforms";
import CREATE_PLATFORM from "../_graphql/mutations/create-platform";

export function useCreatePlatform() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreatePlatformInput) =>
      fetchQuery<{
        createPlatform: { success: boolean; platform: Platform };
      }>({ query: CREATE_PLATFORM, variables: { input } }).then(
        (data) => data.createPlatform,
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PLATFORMS_KEY }),
  });
}
