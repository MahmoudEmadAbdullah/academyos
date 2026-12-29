import Link from "next/link";
import { IconCheck } from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import type { PlatformOverview } from "@/lib/apis/overview.api";
import type { Platform } from "@/lib/types/platforms";
import { builderHref, platformHref } from "@/lib/utils/platform-path";

interface Props {
  platform: Platform;
  overview: PlatformOverview;
}

export async function SetupChecklist({ platform, overview }: Props) {
  const t = await getTranslations("overview");
  const to = (section = "") => platformHref(platform.subdomain, section);

  const steps = [
    {
      key: "theme",
      done: Boolean(overview.theme),
      href: to("/theme"),
    },
    {
      key: "content",
      done: Boolean(overview.theme?.lastPublishedAt),
      href: builderHref(platform.subdomain),
    },
    {
      key: "logo",
      done: Boolean(platform.logo?.fileUrl),
      href: to("/settings/general"),
    },
    {
      key: "description",
      done: Boolean(platform.description?.trim()),
      href: to("/settings/general"),
    },
    {
      key: "language",
      done: overview.languages.some((item) => item.published),
      href: to("/settings/languages"),
    },
    {
      key: "domain",
      done: overview.domains.some((item) => item.verified && item.enabled),
      href: to("/settings/domains"),
      optional: true,
    },
  ];

  const done = steps.filter((step) => step.done).length;
  const percent = Math.round((done / steps.length) * 100);
  const complete = done === steps.length;

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">
            {complete ? t("setupDoneTitle") : t("setupTitle")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {complete ? t("setupDoneHint") : t("setupHint")}
          </p>
        </div>

        <ProgressRing percent={percent} label={`${done}/${steps.length}`} />
      </header>

      <ol className="p-2">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2 transition-colors",
                step.done ? "text-muted-foreground" : "hover:bg-muted",
              )}
            >
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                  step.done
                    ? "border-transparent bg-success/12 text-success"
                    : "border-dashed border-muted-foreground/40 group-hover:border-primary",
                )}
              >
                {step.done && <IconCheck className="size-3 [stroke-width:2.5]" />}
              </span>

              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block truncate text-sm",
                    step.done ? "line-through decoration-muted-foreground/40" : "font-medium",
                  )}
                >
                  {t(`step.${step.key}`)}
                </span>
                {!step.done && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {t(`stepHint.${step.key}`)}
                  </span>
                )}
              </span>

              {step.optional && !step.done && (
                <Badge variant="muted" size="sm">
                  {t("optional")}
                </Badge>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ProgressRing({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      className="relative grid size-12 shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(var(--color-primary) ${percent * 3.6}deg, var(--color-muted) 0deg)`,
      }}
      role="img"
      aria-label={label}
    >
      <span className="grid size-[40px] place-items-center rounded-full bg-card">
        <span className="text-xs font-semibold tabular-nums" dir="ltr">
          {label}
        </span>
      </span>
    </div>
  );
}
