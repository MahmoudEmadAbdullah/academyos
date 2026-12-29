"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconArrowUpRight, IconCircleCheck, IconLock, IconPlus, IconSearch, IconSearchOff } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";
import type { PaymentInstallation } from "@/lib/types/commerce";

import { usePaymentActions } from "../../payments/_hooks/use-payment-methods";
import { APP_CATEGORIES, type AppCategory, type AppEntry, useAppsCatalog } from "../_hooks/use-apps-catalog";
import { useMeetingAppActions } from "../_hooks/use-meeting-apps";
import { useMeetingReturn } from "../_hooks/use-meeting-return";
import { AppLogo } from "./app-logo";

type Filter = "all" | "installed" | AppCategory;

export function AppsView() {
  const t = useTranslations("apps");
  const { platform, subdomain } = usePlatform();
  const catalog = useAppsCatalog();
  const paymentActions = usePaymentActions();
  const meetingActions = useMeetingAppActions();
  const returned = useMeetingReturn();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const router = useRouter();

  const { access, entries, installed } = catalog;
  if (!access.payments && !access.messaging && !access.meetings) {
    return (
      <Alert>
        <IconLock />
        <AlertTitle>{t("market.noAccessTitle")}</AlertTitle>
        <AlertDescription>{t("market.noAccessHint")}</AlertDescription>
      </Alert>
    );
  }

  if (catalog.isPending) return <MarketSkeleton />;

  if (catalog.isError && entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconAlertTriangle className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{t("loadError")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={catalog.refetch}>
          {t("whatsapp.retry")}
        </Button>
      </div>
    );
  }

  const categories = APP_CATEGORIES.filter((key) => access[key]);
  const count = (key: Filter) =>
    key === "all" ? entries.length : key === "installed" ? installed.length : entries.filter((entry) => entry.category === key).length;
  const visible = entries
    .filter((entry) => (filter === "all" ? true : filter === "installed" ? installed.includes(entry) : entry.category === filter))
    .filter((entry) => !search || [entry.name, entry.kicker, entry.tagline, entry.description].some((text) => text.toLowerCase().includes(search)));
  const currency = platform.settings?.currency?.currencyCode?.toUpperCase() ?? null;

  const install = (entry: AppEntry) => {
    if (entry.payment) {
      paymentActions.install.mutate(entry.payment.key, {
        onSuccess: (installation: PaymentInstallation) => router.push(platformHref(subdomain, `/apps/payments/${installation._id}`)),
      });
    } else if (entry.meeting) {
      router.push(platformHref(subdomain, entry.manageHref));
    }
  };
  const busyId = paymentActions.install.isPending
    ? `payment:${paymentActions.install.variables}`
    : meetingActions.connect.isPending
      ? `meeting:${meetingActions.connect.variables?.provider}`
      : null;
  const errorFor = (entry: AppEntry) =>
    entry.payment && paymentActions.install.variables === entry.payment.key
      ? paymentActions.install.error?.message
      : entry.meeting && meetingActions.connect.variables?.provider === entry.meeting.provider
        ? meetingActions.connect.error?.message
        : undefined;

  return (
    <div className="space-y-6">
      {returned && (
        <Alert variant={returned.result === "connected" ? "default" : "destructive"}>
          {returned.result === "connected" ? <IconCircleCheck /> : <IconAlertTriangle />}
          <AlertTitle>{t(`meetings.result.${returned.result}.title`, { name: t(`meetings.${returned.provider}.name`) })}</AlertTitle>
          <AlertDescription>{t(`meetings.result.${returned.result}.hint`)}</AlertDescription>
        </Alert>
      )}

      <InstalledStrip
        entries={installed}
        subdomain={subdomain}
        active={filter === "installed"}
        onToggle={() => setFilter(filter === "installed" ? "all" : "installed")}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t("market.filters")}>
          {(["all", "installed", ...categories] as Filter[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {t(key === "all" ? "all" : key === "installed" ? "market.installed" : `category.${key}.title`)}
              <span className={cn("text-xs tabular-nums", filter === key ? "text-primary-foreground/75" : "text-muted-foreground/70")}>{count(key)}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("market.search")}
            aria-label={t("market.search")}
            className="ps-9"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconSearchOff className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t(filter === "installed" && !search ? "market.noneInstalledTitle" : "market.emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t(filter === "installed" && !search ? "market.noneInstalledHint" : "market.emptyHint")}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((entry) => (
            <AppCard
              key={entry.id}
              entry={entry}
              subdomain={subdomain}
              currency={currency}
              busy={busyId === entry.id}
              locked={Boolean(busyId)}
              error={errorFor(entry)}
              onInstall={() => install(entry)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function InstalledStrip({ entries, subdomain, active, onToggle }: { entries: AppEntry[]; subdomain: string; active: boolean; onToggle: () => void }) {
  const t = useTranslations("apps.market");
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border bg-card px-5 py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{t("installedTitle", { count: entries.length })}</p>
        <p className="text-xs text-muted-foreground">{t(entries.length ? "installedHint" : "installedEmpty")}</p>
      </div>
      {entries.length > 0 && (
        <>
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            {entries.map((entry) => (
              <Link
                key={entry.id}
                href={platformHref(subdomain, entry.manageHref)}
                title={entry.name}
                aria-label={entry.name}
                className="relative rounded-xl outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <AppLogo logo={entry.logo} size="md" />
                {entry.state === "broken" && <span aria-hidden className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-destructive ring-2 ring-card" />}
              </Link>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="ms-auto" onClick={onToggle}>
            {t(active ? "showAll" : "showInstalled")}
          </Button>
        </>
      )}
    </section>
  );
}

function AppCard({
  entry,
  subdomain,
  currency,
  busy,
  locked,
  error,
  onInstall,
}: {
  entry: AppEntry;
  subdomain: string;
  currency: string | null;
  busy: boolean;
  locked: boolean;
  error?: string;
  onInstall: () => void;
}) {
  const t = useTranslations("apps");
  const installed = entry.state === "installed" || entry.state === "broken";
  const payment = entry.payment;
  const unsupported = Boolean(payment && currency && payment.currencies && !payment.currencies.includes(currency));
  const canAddAnother = Boolean(payment && installed && !payment.singleton && entry.editable);
  const installHref = entry.id === "whatsapp" ? platformHref(subdomain, entry.manageHref) : null;
  const ltrDetail = Boolean(entry.detail && /[@+]/.test(entry.detail));

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5",
        installed && "border-primary/25",
      )}
    >
      {entry.logo.kind === "image" && (
        <span
          aria-hidden
          className="pointer-events-none absolute -end-12 -top-12 size-36 rounded-full opacity-[0.06] blur-2xl transition-opacity group-hover:opacity-[0.12]"
          style={{ backgroundColor: entry.logo.color }}
        />
      )}

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3.5">
          <AppLogo logo={entry.logo} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate text-base font-semibold leading-tight">{entry.name}</p>
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{t("market.free")}</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">{entry.kicker}</p>
            <div className="flex flex-wrap gap-1 pt-1">
              <Badge variant="outline" size="sm">
                {t(`category.${entry.category}.title`)}
              </Badge>
              {entry.isNew && !installed && <Badge size="sm">{t("market.new")}</Badge>}
              {installed && (
                <Badge variant={entry.state === "broken" ? "destructive" : "success"} size="sm">
                  <BadgeDot />
                  {t(entry.state === "broken" ? "market.broken" : "market.installedBadge")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          {entry.tagline && <p className="text-sm font-medium">{entry.tagline}</p>}
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{entry.description}</p>
        </div>

        {unsupported && payment && (
          <p className="flex items-start gap-1.5 rounded-lg bg-warning/10 px-2.5 py-2 text-xs text-foreground">
            <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
            {t("market.currencyUnsupported", { name: payment.name, currency: currency ?? "" })}
          </p>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <div className="flex min-h-14 items-center justify-between gap-3 border-t bg-muted/30 px-5 py-3">
        <p className="min-w-0 truncate text-xs text-muted-foreground" dir={ltrDetail && installed ? "ltr" : undefined}>
          {installed && entry.detail ? entry.detail : t(`market.meta.${entry.category}`)}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          {installed ? (
            <>
              {canAddAnother && (
                <Button size="icon-sm" variant="ghost" disabled={locked} onClick={onInstall} aria-label={t("market.addAnother")} title={t("market.addAnother")}>
                  {busy ? <Spinner /> : <IconPlus />}
                </Button>
              )}
              <Button size="sm" variant="outline" nativeButton={false} render={<Link href={platformHref(subdomain, entry.manageHref)} />}>
                {t("market.open")}
                <IconArrowUpRight data-icon="inline-end" />
              </Button>
            </>
          ) : entry.state === "unavailable" ? (
            <Badge variant="muted">{t("soon")}</Badge>
          ) : !entry.editable ? (
            <span className="text-xs text-muted-foreground">{t("market.readOnly")}</span>
          ) : installHref ? (
            <Button size="sm" nativeButton={false} render={<Link href={installHref} />}>
              <IconPlus data-icon="inline-start" />
              {t("market.install")}
            </Button>
          ) : (
            <Button size="sm" disabled={locked} onClick={onInstall}>
              {busy ? <Spinner data-icon="inline-start" /> : <IconPlus data-icon="inline-start" />}
              {t(entry.meeting ? "market.connect" : "market.install")}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

function MarketSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-20 rounded-2xl" />
      <div className="flex gap-1.5">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-64 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
