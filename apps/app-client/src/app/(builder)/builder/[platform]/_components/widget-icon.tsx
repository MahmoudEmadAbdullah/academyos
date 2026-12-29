import { IconCube } from "@easy-edu/icons";
import { cn } from "cn";

export function WidgetIcon({ className, mono = false }: { className?: string; mono?: boolean }) {
  return <IconCube mono={mono} className={cn("shrink-0", className)} aria-hidden="true" />;
}
