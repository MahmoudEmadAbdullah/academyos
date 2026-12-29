import type { ComponentProps } from "react";
import { cn } from "cn";

const VARIANTS = {
  primary: "btn-p",
  outline: "btn-o",
  white: "btn-w",
  glass: "btn-g",
} as const;

type Props = ComponentProps<"a"> & { variant?: keyof typeof VARIANTS; size?: "md" | "sm" };

export function Button({ variant = "primary", size = "md", className, ...props }: Props) {
  return <a className={cn("btn", VARIANTS[variant], size === "sm" && "btn-sm", className)} {...props} />;
}
