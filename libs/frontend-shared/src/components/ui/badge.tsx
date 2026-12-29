import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-transparent font-medium [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary",
        success: "bg-success/12 text-success",
        warning: "bg-warning/12 text-warning",
        destructive: "bg-destructive/10 text-destructive",
        muted: "bg-muted text-muted-foreground",
        outline: "border-border text-muted-foreground",
      },
      size: {
        sm: "px-1.5 py-0.5 text-[0.625rem] [&_svg:not([class*='size-'])]:size-3",
        default: "px-2 py-0.5 text-[0.6875rem] [&_svg:not([class*='size-'])]:size-3",
        lg: "px-2.5 py-1 text-xs [&_svg:not([class*='size-'])]:size-3.5",
      },
      bordered: { true: "", false: "" },
    },
    compoundVariants: [
      { bordered: true, variant: "default", class: "border-primary/30" },
      { bordered: true, variant: "success", class: "border-success/30" },
      { bordered: true, variant: "warning", class: "border-warning/30" },
      { bordered: true, variant: "destructive", class: "border-destructive/30" },
      { bordered: true, variant: "muted", class: "border-border" },
    ],
    defaultVariants: { variant: "default", size: "default", bordered: false },
  },
);

function Badge({
  className,
  variant,
  size,
  bordered,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, size, bordered, className }))}
      {...props}
    />
  );
}

function BadgeDot({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="badge-dot"
      aria-hidden="true"
      className={cn("size-1.5 rounded-full bg-current", className)}
      {...props}
    />
  );
}

export { Badge, BadgeDot, badgeVariants };
