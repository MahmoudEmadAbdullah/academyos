import { IMPLIED_PLATFORM_READS } from "@academyos/constants";
import { PlatformAction as PlatformActionEnum } from "@academyos/enums";
import type { PlatformAction } from "@/lib/types/platforms";

const KEY_OF = Object.fromEntries(
  Object.entries(PlatformActionEnum).map(([key, value]) => [value, key]),
) as Record<PlatformActionEnum, PlatformAction>;

export const IMPLIED_READS = Object.fromEntries(
  Object.entries(IMPLIED_PLATFORM_READS).map(([write, read]) => [KEY_OF[write as PlatformActionEnum], KEY_OF[read]]),
) as Partial<Record<PlatformAction, PlatformAction>>;
