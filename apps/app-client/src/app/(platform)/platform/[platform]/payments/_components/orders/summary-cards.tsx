"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconArrowUpRight, IconCash, IconClockHour4, IconReceipt } from "@easy-edu/icons";
import { cn } from "cn";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { useOrdersSummary } from "@/hooks/platforms/use-orders-summary";
import { platformHref } from "@/lib/utils/platform-path";

export function SummaryCards() {
  const t = useTranslations("payments.orders");
  const money = useMoneyFormat();
  const { subdomain } = usePlatform();
  const summary = useOrdersSummary();

  if (summary.isPending) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  const data = summary.data;
  const waiting = data?.awaitingReview ?? 0;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Link
        href={platformHref(subdomain, "/payments/review")}
        className={cn(
          "group flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40",
          waiting > 0 && "border-warning/40 bg-warning/[0.04]",
        )}
      >
        <div className="flex items-center justify-between">
          <Stat icon={IconClockHour4} label={t("awaitingReview")} />
          <IconArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 rtl:-scale-x-100" />
        </div>
        <p className="text-2xl font-semibold tabular-nums">{waiting}</p>
      </Link>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <Stat icon={IconReceipt} label={t("paidCount")} />
        <p className="text-2xl font-semibold tabular-nums">{data?.paidCount ?? 0}</p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <Stat icon={IconCash} label={t("revenue30d")} />
        <p className="text-2xl font-semibold tabular-nums">{money(data?.revenue30dMinor ?? 0, data?.currency)}</p>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label }: { icon: typeof IconCash; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-6 text-icon" aria-hidden="true" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
