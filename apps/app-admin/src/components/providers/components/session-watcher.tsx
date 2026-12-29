"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

import { forceLogout, invalidateTokenCache } from "@/lib/apis/graphql-client";
import { onLogoutElsewhere } from "@/lib/utils/auth-broadcast";

export function SessionWatcher() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "authenticated" && session?.error) {
      void forceLogout(session.error);
    }
  }, [session?.error, status]);

  useEffect(
    () =>
      onLogoutElsewhere(() => {
        invalidateTokenCache();
        window.location.reload();
      }),
    [],
  );

  return null;
}
