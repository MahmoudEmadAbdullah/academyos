import type { ComponentType } from "react";

import { AtlasMark } from "./atlas-mark";

export const ASSISTANT = {
  name: { ar: "أطلس", en: "Atlas" },
  icon: AtlasMark as ComponentType<{ className?: string; live?: boolean }>,
} as const;

export const ASSISTANT_MIN_WIDTH = 340;
export const ASSISTANT_MAX_WIDTH = 760;
export const ASSISTANT_DEFAULT_WIDTH = 420;
export const ASSISTANT_EXPANDED_RATIO = 0.62;
