import {
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandTelegram,
  IconBrandTiktok,
  IconBrandWhatsapp,
  IconBrandX,
  IconBrandYoutube,
  IconMail,
  IconMapPin,
  IconPhone,
  IconWorld,
  type Icon,
} from "@easy-edu/icons";

import type { SupportChannelKind } from "@/lib/site-api";

const ICONS: Record<SupportChannelKind, Icon> = {
  phone: IconPhone,
  whatsapp: IconBrandWhatsapp,
  email: IconMail,
  address: IconMapPin,
  facebook: IconBrandFacebook,
  instagram: IconBrandInstagram,
  tiktok: IconBrandTiktok,
  youtube: IconBrandYoutube,
  linkedin: IconBrandLinkedin,
  x: IconBrandX,
  telegram: IconBrandTelegram,
  website: IconWorld,
};

export function ChannelIcon({ kind, className }: { kind: SupportChannelKind; className?: string }) {
  const Glyph = ICONS[kind] ?? IconWorld;
  return <Glyph className={className} stroke={1.75} aria-hidden="true" />;
}
