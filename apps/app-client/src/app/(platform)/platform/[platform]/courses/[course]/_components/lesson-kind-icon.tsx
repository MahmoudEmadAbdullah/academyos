import { IconFileText, IconFileTypePdf, IconPlayerPlay } from "@easy-edu/icons";

import type { LessonKind } from "@/lib/types/platforms";

const ICONS = {
  VIDEO: IconPlayerPlay,
  FILE: IconFileTypePdf,
  TEXT: IconFileText,
} as const;

export function LessonKindIcon({ kind, className }: { kind: LessonKind; className?: string }) {
  const Icon = ICONS[kind];
  return <Icon className={className} />;
}
