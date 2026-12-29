import { cn } from "cn";

import { SafeImage } from "./safe-image";
import { initialsOf } from "../../lib/utils/format";

const SIZES = {
  xs: "size-6 text-[0.625rem]",
  sm: "size-8 text-xs",
  md: "size-9 text-sm",
  lg: "size-12 text-base",
} as const;

const TONES = {
  brand: "bg-primary/10 text-primary",
  muted: "bg-muted text-muted-foreground",
  danger: "bg-destructive/10 text-destructive",
} as const;

const SHAPES = {
  circle: "rounded-full",
  rounded: "rounded-lg",
} as const;

export type AvatarSize = keyof typeof SIZES;
export type AvatarTone = keyof typeof TONES;
export type AvatarShape = keyof typeof SHAPES;

export function UserAvatar({
  name,
  src,
  size = "md",
  tone = "brand",
  shape = "circle",
  initials,
  className,
}: {
  name?: string | null;
  src?: string | null;
  size?: AvatarSize;
  tone?: AvatarTone;
  shape?: AvatarShape;
  initials?: string;
  className?: string;
}) {
  return (
    <SafeImage
      src={src}
      alt={name ?? ""}
      className={cn(
        "shrink-0 font-bold",
        SIZES[size],
        TONES[tone],
        SHAPES[shape],
        className,
      )}
      imgClassName={SHAPES[shape]}
      fallback={<span aria-hidden="true">{initials ?? initialsOf(name)}</span>}
    />
  );
}
