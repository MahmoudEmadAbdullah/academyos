import {
  IconBulb,
  IconMessageCircleQuestion,
  IconMessages,
  IconSpeakerphone,
  type TablerIcon,
} from "@easy-edu/icons";

import type { CommunityKind } from "../_hooks/use-community";
import { COMMUNITY_PATH as COMMUNITY_ROUTE } from "@academyos/constants";

export { COMMUNITY_ROUTE };

export const KIND_ICON: Record<CommunityKind, TablerIcon> = {
  question: IconMessageCircleQuestion,
  discussion: IconMessages,
  announcement: IconSpeakerphone,
  feature: IconBulb,
};

export const communityPostHref = (id: string) => `${COMMUNITY_ROUTE}/${id}`;
export const communityMemberHref = (id: string) => `${COMMUNITY_ROUTE}/members/${id}`;
