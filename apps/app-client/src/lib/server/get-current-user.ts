import { cache } from "react";

import { auth } from "@/auth";
import { getCurrentUser as fetchCurrentUser } from "@/lib/apis/auth.api";
import type { AuthUser } from "@/lib/types/auth";

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const session = await auth();
  if (!session?.accessToken || session.error) return null;

  try {
    return await fetchCurrentUser();
  } catch {
    return null;
  }
});
