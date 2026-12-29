import type { TablerIcon } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "./icon-badge";

const VALUE_TONES = {
  default: "",
  warning: "text-warning",
  danger: "text-destructive",
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
  loading,
  progress,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: TablerIcon;
  tone?: keyof typeof VALUE_TONES;
  loading?: boolean;
  progress?: number;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border bg-card p-5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-1.5 text-2xl font-bold tracking-tight tabular-nums",
            loading ? "animate-pulse text-muted-foreground" : VALUE_TONES[tone],
          )}
        >
          {loading ? "—" : value}
        </p>
        {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
        {progress !== undefined && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} />
          </div>
        )}
      </div>
      <IconBadge icon={icon} size="md" />
    </div>
  );
}
