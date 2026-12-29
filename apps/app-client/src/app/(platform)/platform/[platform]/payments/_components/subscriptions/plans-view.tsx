"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconArrowLeft, IconBuildingSkyscraper, IconWorld } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { useSubscriptionPlans } from "../../_hooks/use-subscriptions";
import { TuitionSettingsCard } from "./tuition-settings-card";

export function SubscriptionPlansView() {
  const t = useTranslations("subscriptions.plans");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { subdomain, can } = usePlatform();
  const plans = useSubscriptionPlans();
  const data = plans.data;

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      {plans.isPending ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : plans.error ? (
        <p className="text-sm text-destructive">{plans.error.message}</p>
      ) : data ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <section className="overflow-hidden rounded-2xl border bg-card">
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <IconWorld className="size-5 text-icon" aria-hidden="true" />
              <h2 className="flex-1 font-semibold">{t("site")}</h2>
              {can("PLATFORM_OFFERS_READ") ? (
                <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={platformHref(subdomain, "/courses/offers")} />}>
                  {t("manageOffers")}
                  <IconArrowLeft data-icon="inline-end" className="ltr:rotate-180" />
                </Button>
              ) : null}
            </div>
            {!data.sitePlans.length ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("noSite")}</p>
            ) : (
              <ul className="divide-y">
                {data.sitePlans.map((plan) => (
                  <li key={plan._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm", !plan.active && "opacity-60")}>
                    <div className="min-w-0 flex-1 basis-52">
                      <p className="font-medium">
                        {plan.title}
                        {!plan.active ? <Badge variant="muted" className="ms-2">{t("inactive")}</Badge> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          plan.scope === "ALL" ? t("allCourses") : plan.courses.map((row) => row.name).join(t("sep")),
                          plan.durationDays ? t("duration", { days: plan.durationDays }) : t("forever"),
                        ].join(t("sep"))}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{money(plan.priceMinor, data.currency)}</span>
                    <span className="w-full text-xs text-muted-foreground sm:w-auto">
                      {t("subscribers", { count: plan.subscribers })}
                      {plan.expiring ? <span className="text-warning">{t("sep")}{t("expiring", { count: plan.expiring })}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border bg-card">
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <IconBuildingSkyscraper className="size-5 text-icon" aria-hidden="true" />
              <h2 className="flex-1 font-semibold">{t("center")}</h2>
              <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={platformHref(subdomain, "/payments/tuition")} />}>
                {t("managePrices")}
                <IconArrowLeft data-icon="inline-end" className="ltr:rotate-180" />
              </Button>
            </div>
            {!data.centerPlans.length ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("noCenter")}</p>
            ) : (
              <ul className="divide-y">
                {data.centerPlans.map((plan) => (
                  <li key={plan._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                    <div className="min-w-0 flex-1 basis-52">
                      <p className="font-medium">
                        {plan.course?.name ?? "—"}
                        {plan.group ? <span className="font-normal text-muted-foreground"> — {plan.group.name}</span> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">{t(`kind.${plan.kind}`)}</p>
                    </div>
                    <span className="font-semibold tabular-nums">{money(plan.amountMinor, data.currency)}</span>
                    <span className="w-full text-xs text-muted-foreground sm:w-auto">
                      {t("subscribers", { count: plan.subscribers })}
                      {plan.overdue ? <span className="text-destructive">{t("sep")}{t("overdue", { count: plan.overdue })}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t px-4 py-2 text-xs text-muted-foreground">{t("graceNote", { days: format.number(data.graceDays) })}</p>
          </section>
        </div>
      ) : null}

      <TuitionSettingsCard />
    </div>
  );
}
