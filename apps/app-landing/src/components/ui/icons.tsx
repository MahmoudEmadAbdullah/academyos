import { IconArrowLeft, IconCheck } from "@easy-edu/icons";
import { cn } from "cn";

export function Check({ className }: { className?: string }) {
  return <IconCheck className={cn("i", className)} aria-hidden="true" />;
}

export function ArrowForward({ className }: { className?: string }) {
  return <IconArrowLeft className={cn("i ltr:-scale-x-100", className)} aria-hidden="true" />;
}
