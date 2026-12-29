import { IconLoader2 as Loader2 } from "@easy-edu/icons";
import { cn } from "cn";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2
      role="status"
      aria-label="جارٍ التحميل"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
