import type { ReactNode } from "react";
import { cn } from "cn";

const TONES = { primary: "bg-p", success: "bg-s", warning: "bg-w", coral: "bg-c" } as const;

export function Badge({
  tone = "primary",
  dot = false,
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return <span className={cn("badge", TONES[tone], dot && "bdot", className)}>{children}</span>;
}
