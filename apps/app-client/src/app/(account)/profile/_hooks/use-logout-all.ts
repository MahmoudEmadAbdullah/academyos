"use client";

import { useMutation } from "@tanstack/react-query";
import { signOut } from "next-auth/react";

import { useFetch } from "@/hooks/core/use-fetch";
import { LOGIN_ROUTE, REMOVE_ACCOUNT_ROUTE } from "@/lib/constants/auth.constant";

import LOGOUT_ALL from "../_graphql/mutations/logout-all";

export function useLogoutAll() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: () =>
      fetchQuery<{
        logoutAll: { success: boolean; message: string; count?: number };
      }>({ query: LOGOUT_ALL }).then((data) => data.logoutAll),
    onSuccess: async () => {
      await fetch(REMOVE_ACCOUNT_ROUTE, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ current: true }),
      }).catch(() => null);
      await signOut({ redirectTo: `${LOGIN_ROUTE}?reason=SESSION_REVOKED` });
    },
  });
}
