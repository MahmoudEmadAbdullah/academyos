"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconArrowRight } from "@easy-edu/icons";
import { cn } from "cn";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import type { AppLogoSpec } from "../_hooks/use-apps-catalog";
import { AppLogo } from "./app-logo";

export function AppPageShell({
  logo,
  name,
  kicker,
  badge,
  description,
  notice,
  aside,
  children,
}: {
  logo: AppLogoSpec;
  name: string;
  kicker: string;
  badge?: ReactNode;
  description: string;
  notice?: ReactNode;
  aside: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <BackToMarket />
      {notice}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border bg-card p-6 sm:p-8">
            <div className="flex flex-wrap items-start gap-5">
              <AppLogo logo={logo} />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
                  {badge}
                </div>
                <p className="text-sm text-muted-foreground">{kicker}</p>
                <p className="max-w-2xl leading-relaxed">{description}</p>
              </div>
            </div>
          </section>
          {children}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-4">{aside}</aside>
      </div>
    </div>
  );
}

export function AppPanel({ title, hint, children, className }: { title?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-4 rounded-2xl border bg-card p-5", className)}>
      {(title || hint) && (
        <div className="space-y-0.5">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function AppDetails({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  const t = useTranslations("apps.page");
  return (
    <AppPanel title={t("details")}>
      <dl className="-my-2.5 divide-y text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3 py-2.5">
            <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
            <dd className="text-end font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </AppPanel>
  );
}

export function BackToMarket() {
  const t = useTranslations("apps.market");
  const { subdomain } = usePlatform();
  return (
    <Link href={platformHref(subdomain, "/apps")} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <IconArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
      {t("title")}
    </Link>
  );
}

export function AppPageSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}
