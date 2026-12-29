import { authedRequest } from "./graphql-client";
import { PLATFORM_SCALARS } from "@/lib/graphql/platform-fields";

import { getMyPlatforms } from "./platforms.api";
import type { Platform, PlatformAccess } from "@/lib/types/platforms";

const ACCESS_FIELDS = `roleId roleKey roleTitle isOwner actions scopedCourses`;

const PLATFORM = `
  query Platform {
    platform {
      success
      message
      platform { ${PLATFORM_SCALARS} }
      access { ${ACCESS_FIELDS} }
    }
  }
`;

export const getPlatform = async (subdomain: string) => {
  const [current, mine] = await Promise.all([
    authedRequest<{
      platform: { platform: Platform; access?: PlatformAccess | null };
    }>(PLATFORM, undefined, { platform: subdomain }),
    getMyPlatforms().catch(() => [] as Platform[]),
  ]);

  const populated = mine.find((item) => item.subdomain === subdomain);

  return {
    platform: { ...current.platform.platform, ...(populated ?? {}) },
    access: current.platform.access ?? null,
  };
};

