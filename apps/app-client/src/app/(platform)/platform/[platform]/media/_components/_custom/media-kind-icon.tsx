import {
  IconFileText,
  IconMusic,
  IconVideo,
  type TablerIcon as Icon,
} from "@easy-edu/icons";

import type { MediaKind } from "@/lib/types/platforms";

const ICONS: Partial<Record<MediaKind, Icon>> = {
  VIDEO: IconVideo,
  AUDIO: IconMusic,
};

export function MediaKindIcon({
  kind,
  className = "size-5",
}: {
  kind: MediaKind;
  className?: string;
}) {
  const Component = ICONS[kind] ?? IconFileText;

  return <Component className={className} aria-hidden="true" />;
}
