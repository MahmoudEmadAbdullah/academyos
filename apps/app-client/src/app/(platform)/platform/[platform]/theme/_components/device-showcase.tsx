import { IconLock } from "@easy-edu/icons";
import { cn } from "cn";

import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";

export function DeviceShowcase({
  src,
  alt,
  host,
  fallback,
  className,
}: {
  src?: string | null;
  alt: string;
  host: string;
  fallback: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative pe-[9%] pb-[7%]", className)}>
      <div className="overflow-hidden rounded-xl border bg-card shadow-lg">
        <div className="flex h-7 items-center gap-1.5 border-b bg-muted/60 px-3" dir="ltr" aria-hidden="true">
          <span className="size-2 rounded-full bg-foreground/15" />
          <span className="size-2 rounded-full bg-foreground/15" />
          <span className="size-2 rounded-full bg-foreground/15" />
          <span className="mx-auto flex max-w-[60%] items-center gap-1 truncate rounded-md bg-background px-2 py-0.5 font-mono text-[0.625rem] text-muted-foreground">
            <IconLock className="size-2.5 shrink-0" />
            <span className="truncate">{host}</span>
          </span>
        </div>
        <SafeImage src={src} alt={alt} className="aspect-[16/10] w-full" imgClassName="theme-pan size-full object-cover" fallback={fallback} />
      </div>

      <div className="absolute end-0 bottom-0 w-[23%] overflow-hidden rounded-[1.1rem] border-[3px] border-foreground/85 bg-card shadow-xl" aria-hidden="true">
        <span className="absolute inset-x-0 top-1 z-10 mx-auto h-1 w-1/4 rounded-full bg-foreground/85" />
        <SafeImage src={src} alt="" className="aspect-[9/18] w-full" imgClassName="theme-pan size-full object-cover [animation-delay:-4s]" fallback={fallback} />
      </div>
    </div>
  );
}

export function ThemeSwatch({ surface, primary }: { surface?: string; primary?: string }) {
  return (
    <span className="flex size-full items-center justify-center" style={{ background: surface ?? "var(--muted)" }}>
      <span className="size-10 rounded-full" style={{ background: primary ?? "var(--primary)" }} />
    </span>
  );
}
