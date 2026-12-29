import { IconCheck, type TablerIcon } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";

export function OptionCard({
  icon,
  tone = "brand",
  title,
  badge,
  features,
  footer,
  children,
  className,
}: {
  icon: TablerIcon;
  tone?: "brand" | "accent" | "success";
  title: React.ReactNode;
  badge?: React.ReactNode;
  features?: React.ReactNode[];
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-5 rounded-2xl border bg-card p-5 md:p-6", className)}>
      <header className="flex items-start gap-3">
        <IconBadge icon={icon} tone={tone} size="md" className="rounded-xl" />
        <div className="min-w-0 space-y-1.5">
          <h2 className="text-base font-semibold">{title}</h2>
          {badge}
        </div>
      </header>

      {children}

      {features && features.length > 0 && (
        <ul className="space-y-2 text-sm text-muted-foreground">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start gap-2">
              <IconCheck className="mt-0.5 size-4 shrink-0 text-success" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      )}

      {footer && <div className="mt-auto pt-1">{footer}</div>}
    </section>
  );
}
