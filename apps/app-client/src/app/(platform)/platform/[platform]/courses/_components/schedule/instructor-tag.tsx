import { cn } from "cn";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

export function InstructorTag({ name, size = "sm", className }: { name: string | null | undefined; size?: "sm" | "md"; className?: string }) {
  if (!name) return null;
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full bg-primary/[0.07] font-medium text-primary dark:bg-primary/15",
        size === "md" ? "py-1 ps-1 pe-3 text-sm" : "py-0.5 ps-0.5 pe-2.5 text-xs",
        className,
      )}
      title={name}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-primary/70 font-semibold text-primary-foreground",
          size === "md" ? "size-7 text-[11px]" : "size-5 text-[9.5px]",
        )}
      >
        {initials(name)}
      </span>
      <span className="truncate">{name}</span>
    </span>
  );
}
