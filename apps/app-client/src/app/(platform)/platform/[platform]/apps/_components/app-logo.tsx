"use client";

import { IconBrandGoogle, IconBrandWhatsapp, IconBrandZoom } from "@easy-edu/icons";
import { cn } from "cn";

import { ProviderMark } from "../../payments/_components/provider-mark";
import type { AppLogoSpec } from "../_hooks/use-apps-catalog";

const BRANDS = {
  whatsapp: { Icon: IconBrandWhatsapp, color: "text-[#25D366]" },
  zoom: { Icon: IconBrandZoom, color: "text-[#0B5CFF]" },
  "google-meet": { Icon: IconBrandGoogle, color: "text-[#1A73E8]" },
} as const;

const ICON_SIZES = { sm: "size-5", md: "size-9", lg: "size-12" } as const;

export function AppLogo({ logo, size = "lg", className }: { logo: AppLogoSpec; size?: keyof typeof ICON_SIZES; className?: string }) {
  if (logo.kind === "image") {
    return <ProviderMark color={logo.color} mark={logo.mark} logo={logo.src} size={size} className={className} />;
  }
  const { Icon, color } = BRANDS[logo.brand];
  const box = { sm: "size-7", md: "size-10", lg: "size-12" }[size];
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center", box, className)}>
      <Icon className={cn(ICON_SIZES[size], color)} stroke={1.5} />
    </span>
  );
}
