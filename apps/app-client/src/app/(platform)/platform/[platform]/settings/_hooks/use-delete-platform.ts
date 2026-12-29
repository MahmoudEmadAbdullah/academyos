"use client";

import { useMutation } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import DELETE_PLATFORM from "../_graphql/mutations/delete-platform";

export function useDeletePlatform() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: () =>
      fetchQuery<{ deletePlatform: { success: boolean; message: string } }>({
        query: DELETE_PLATFORM,
      }).then((data) => data.deletePlatform),
  });
}
