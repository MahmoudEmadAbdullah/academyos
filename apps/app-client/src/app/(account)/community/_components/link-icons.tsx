import { IconBrandFacebook, IconBrandInstagram, IconBrandLinkedin, IconBrandTiktok, IconBrandX, IconBrandYoutube, IconWorld, type TablerIcon } from "@easy-edu/icons";

import type { CommunityLinkKind } from "../_hooks/use-community";

export const LINK_ICON: Record<CommunityLinkKind, TablerIcon> = {
  website: IconWorld,
  linkedin: IconBrandLinkedin,
  facebook: IconBrandFacebook,
  instagram: IconBrandInstagram,
  youtube: IconBrandYoutube,
  x: IconBrandX,
  tiktok: IconBrandTiktok,
};
