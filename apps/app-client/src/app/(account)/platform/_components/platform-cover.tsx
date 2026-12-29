import { cn } from "cn";

import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import type { Platform } from "@/lib/types/platforms";

const TINTS = [
  "from-[var(--blue-500)] to-[var(--blue-800)]",
  "from-[var(--coral-500)] to-[var(--coral-700)]",
  "from-[var(--blue-800)] to-[var(--blue-950)]",
  "from-[var(--blue-400)] to-[var(--blue-600)]",
] as const;

export function platformTint(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return TINTS[Math.abs(hash) % TINTS.length];
}

export function PlatformMark({ platform, className }: { platform: Platform; className?: string }) {
  const initial = (
    <span className={cn("flex size-full items-center justify-center bg-gradient-to-br font-bold text-white", platformTint(platform._id))}>
      {platform.name.trim().charAt(0).toUpperCase()}
    </span>
  );

  return (
    <SafeImage
      src={platform.logo?.fileUrl}
      alt=""
      className={cn("shrink-0 overflow-hidden bg-card", className)}
      imgClassName="object-cover"
      fallback={initial}
    />
  );
}

export function PlatformCover({ platform, muted }: { platform: Platform; muted?: boolean }) {
  const tint = platformTint(platform._id);

  return (
    <div aria-hidden className="relative bg-[var(--blue-50)] px-4 pt-4 dark:bg-[var(--blue-950)]/40">
      <div
        className={cn(
          "overflow-hidden rounded-t-xl bg-white shadow-[0_10px_28px_-14px_rgba(3,27,65,0.45)] transition-transform duration-500 group-hover:-translate-y-1",
          muted && "grayscale-[0.6]",
        )}
      >
        <div className="flex h-5 items-center gap-1 border-b border-[var(--blue-100)] px-2.5">
          <i className="size-1.5 rounded-full bg-[var(--coral-300)]" />
          <i className="size-1.5 rounded-full bg-[var(--blue-100)]" />
          <i className="size-1.5 rounded-full bg-[var(--blue-100)]" />
        </div>

        <div className="flex h-7 items-center justify-between px-3">
          <span className="flex min-w-0 items-center gap-1.5">
            <PlatformMark platform={platform} className="size-3.5 rounded-[4px] text-[7px]" />
            <span className="truncate text-[9px] font-bold text-[var(--blue-950)]">{platform.name}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-1 w-4 rounded-full bg-[var(--blue-100)]" />
            <i className="h-1 w-4 rounded-full bg-[var(--blue-100)]" />
            <i className={cn("h-2.5 w-7 rounded-full bg-gradient-to-l", tint)} />
          </span>
        </div>

        <div className={cn("mx-3 flex h-[52px] flex-col justify-center gap-1.5 rounded-lg bg-gradient-to-br px-3", tint)}>
          <i className="h-1.5 w-1/2 rounded-full bg-white/90" />
          <i className="h-1 w-1/3 rounded-full bg-white/55" />
          <i className="mt-0.5 h-2.5 w-10 rounded-full bg-[var(--coral-500)] ring-1 ring-white/30" />
        </div>

        <div className="grid grid-cols-3 gap-1.5 px-3 py-2.5">
          <i className="h-8 rounded-md bg-[var(--blue-50)]" />
          <i className="h-8 rounded-md bg-[var(--coral-100)]" />
          <i className="h-8 rounded-md bg-[var(--blue-50)]" />
        </div>
      </div>
    </div>
  );
}
