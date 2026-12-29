import { type TablerIcon } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";

export type HeroStat = {
  key: string;
  icon: TablerIcon;
  label: string;
  value: React.ReactNode;
  tone?: "brand" | "success" | "accent";
};

export function SettingsHero({
  title,
  description,
  stats,
  action,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  stats?: HeroStat[];
  action?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl border bg-card">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-l from-primary/[0.07] via-transparent to-transparent ltr:bg-linear-to-r"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-5 p-5 md:p-6">
        <div className="min-w-0 max-w-2xl space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
          {description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>

        {(stats?.length || action) && (
          <div className="flex flex-wrap items-center gap-3">
            {stats?.map((stat) => (
              <div
                key={stat.key}
                className="flex min-w-32 items-center gap-3 rounded-xl border bg-background/80 px-3.5 py-2.5"
              >
                <IconBadge icon={stat.icon} tone={stat.tone ?? "brand"} />
                <div className="leading-tight">
                  <p data-num className="text-lg font-semibold">
                    {stat.value}
                  </p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            ))}
            {action}
          </div>
        )}
      </div>
    </section>
  );
}
