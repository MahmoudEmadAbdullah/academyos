import { cn } from "cn";

import { ASSISTANT } from "./assistant.constant";

export function AssistantAvatar({
  size = "md",
  live = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  live?: boolean;
  className?: string;
}) {
  const Icon = ASSISTANT.icon;

  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center", className)}>
      <Icon live={live} className={cn(size === "sm" && "size-7", size === "md" && "size-10", size === "lg" && "size-20")} />
    </span>
  );
}
