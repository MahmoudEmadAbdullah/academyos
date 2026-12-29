import { type TablerIcon } from "@easy-edu/icons";
import { cn } from "cn";

const TONES = {
  accent: "text-icon",
  brand: "text-icon",
  success: "text-icon",
  danger: "text-destructive",
} as const;

const SIZES = {
  sm: "size-6",
  md: "size-7",
  lg: "size-10",
} as const;

export function IconBadge({
  icon: Icon,
  tone = "brand",
  size = "sm",
  className,
}: {
  icon: TablerIcon;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return <Icon data-slot="icon-badge" aria-hidden="true" className={cn("shrink-0", TONES[tone], SIZES[size], className)} />;
}
