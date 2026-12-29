import { cn } from "cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("size-9 shrink-0 text-primary", className)}
    >
      <path
        d="M12 50 29.5 17Q32 12.5 34.5 17L52 50"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="42" r="4.6" fill="var(--coral-500)" />
    </svg>
  );
}

export function BrandLockup({
  className,
  markClassName,
  inverted,
}: {
  className?: string;
  markClassName?: string;
  inverted?: boolean;
}) {
  return (
    <span
      dir="ltr"
      role="img"
      aria-label="AcademyOS — أكاديمي أو إس"
      className={cn("inline-flex w-fit items-center gap-2.5", className)}
    >
      <LogoMark className={cn("size-9", inverted && "text-white", markClassName)} />
      <span className="grid gap-1 leading-none" aria-hidden="true">
        <span className="font-sans text-[1.35em] tracking-tight">
          <span className={cn("font-normal", inverted ? "text-white/85" : "text-foreground")}>academy</span>
          <span className={cn("font-bold", inverted ? "text-white" : "text-primary")}>OS</span>
        </span>
        <span
          className={cn(
            "text-[0.7em] font-medium",
            inverted ? "text-white/70" : "text-muted-foreground",
          )}
        >
          أكاديمي أو إس
        </span>
      </span>
    </span>
  );
}
