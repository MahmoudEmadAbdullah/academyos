import type { TablerIcon } from "@easy-edu/icons";
import { cn } from "cn";

export function NavBadge({
  icon: Icon,
  active,
  muted,
}: {
  icon: TablerIcon;
  active?: boolean;
  muted?: boolean;
}) {
  return (
    <span
      data-slot="nav-badge"
      className={cn(
        "flex size-[26px] shrink-0 items-center justify-center transition-colors",
        "group-data-[collapsible=icon]:size-[25px] group-data-[collapsible=icon]:[&>svg]:size-[21px]!",
        active ? "text-sidebar-primary" : "text-icon",
        muted && "opacity-50",
      )}
    >
      <Icon className="size-[22px]!" aria-hidden="true" />
    </span>
  );
}
