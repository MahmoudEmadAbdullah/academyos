import { cache } from "react";

import { auth } from "@/auth";
import { getCurrentAdmin as fetchCurrentAdmin } from "@/lib/apis/auth.api";
import type { AdminSession } from "@/lib/types/auth";

export const getCurrentAdmin = cache(async (): Promise<AdminSession | null> => {
  const session = await auth();
  if (!session?.accessToken || session.error) return null;

  try {
    return await fetchCurrentAdmin();
  } catch {
    return null;
  }
});
