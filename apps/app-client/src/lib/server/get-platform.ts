import { cache } from "react";
import { notFound } from "next/navigation";

import { getPlatform as fetchPlatform } from "@/lib/apis/platform.api";
import { ApiError } from "@/lib/apis/graphql-client";
import type {
  Platform,
  PlatformAccess,
  PlatformAction,
} from "@/lib/types/platforms";

export type ActivePlatform = {
  platform: Platform;
  access: PlatformAccess | null;
};

const MEANS_NOT_FOUND = new Set(["NOT_FOUND", "FORBIDDEN"]);

export const getActivePlatform = cache(
  async (subdomain: string): Promise<ActivePlatform | null> => {
    try {
      return await fetchPlatform(subdomain);
    } catch (error) {
      if (error instanceof ApiError && MEANS_NOT_FOUND.has(error.code)) {
        if (process.env.NODE_ENV !== "production") {
          console.info(`[platform:${subdomain}] ← 404 (${error.code}): ${error.message}`);
        }
        return null;
      }

      console.error(`[platform:${subdomain}]`, error);
      throw error;
    }
  },
);

export const can = (access: PlatformAccess | null, action: PlatformAction) =>
  Boolean(access?.isOwner || access?.actions?.includes(action));

export async function requirePlatform(
  params: Promise<{ platform: string }>,
): Promise<ActivePlatform> {
  const { platform } = await params;

  const active = await getActivePlatform(decodeURIComponent(platform));

  if (!active) notFound();
  return active;
}
