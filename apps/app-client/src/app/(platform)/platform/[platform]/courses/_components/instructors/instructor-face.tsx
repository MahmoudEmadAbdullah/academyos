import { cn } from "cn";

export function InstructorFace({ name, photoUrl, className }: { name: string; photoUrl: string | null; className?: string }) {
  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoUrl} alt="" className={cn("size-12 shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-12 shrink-0 place-items-center rounded-full bg-muted font-semibold text-muted-foreground", className)}
    >
      {name.trim().charAt(0) || "؟"}
    </span>
  );
}
