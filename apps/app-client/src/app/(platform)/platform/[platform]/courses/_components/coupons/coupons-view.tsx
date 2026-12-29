"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import {
  IconCalendarEvent,
  IconCheck,
  IconCopy,
  IconDiscount2,
  IconPencil,
  IconPlus,
  IconReceipt,
  IconTicket,
  IconTrash,
  IconUsers,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import type { Coupon } from "@/lib/types/commerce";

import { useCouponActions, useCoupons } from "../../_hooks/use-coupons";
import { CouponDialog } from "./coupon-dialog";
import { type CouponStatus, couponStatus } from "./coupon-status";

const STATUS_BADGE: Record<CouponStatus, "success" | "default" | "muted" | "warning"> = {
  live: "success",
  scheduled: "default",
  paused: "muted",
  expired: "muted",
  exhausted: "warning",
};

export function CouponsView() {
  const t = useTranslations("coupons");
  const { can } = usePlatform();
  const editable = can("PLATFORM_OFFERS_WRITE");
  const money = useMoneyFormat();
  const confirm = useConfirm();
  const coupons = useCoupons();
  const { save, remove } = useCouponActions();
  const now = useNow({ updateInterval: 60_000 }).getTime();
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);

  if (coupons.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <Skeleton key={index} className="h-44 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (coupons.error || !coupons.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => coupons.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const { currency } = coupons.data;
  const rows = coupons.data.coupons;

  const destroy = async (coupon: Coupon) => {
    const ok = await confirm({
      title: t("deleteTitle", { code: coupon.code }),
      description: t("deleteHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) remove.mutate(coupon._id);
  };

  const create = editable ? (
    <Button onClick={() => setEditing("new")}>
      <IconPlus data-icon="inline-start" />
      {t("new")}
    </Button>
  ) : null;

  const totals = [
    { key: "live", icon: IconTicket, value: String(rows.filter((row) => couponStatus(row, now) === "live").length) },
    { key: "uses", icon: IconUsers, value: String(rows.reduce((sum, row) => sum + row.usedCount, 0)) },
    { key: "revenue", icon: IconReceipt, value: money(rows.reduce((sum, row) => sum + row.revenueMinor, 0), currency) },
    { key: "discount", icon: IconDiscount2, value: money(rows.reduce((sum, row) => sum + row.discountMinor, 0), currency) },
  ];

  return (
    <div className="space-y-5">
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <IconTicket className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
          {create}
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {totals.map(({ key, icon: Icon, value }) => (
              <div key={key} className="rounded-2xl border bg-card p-4 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
                  <dt className="min-w-0 truncate text-sm text-muted-foreground">{t(`total.${key}`)}</dt>
                </div>
                <dd className="mt-3 truncate text-2xl font-semibold tabular-nums leading-[1.5] tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t("paidOnlyHint")}</p>
            {create}
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {rows.map((coupon) => (
              <CouponTicket
                key={coupon._id}
                coupon={coupon}
                status={couponStatus(coupon, now)}
                currency={currency}
                editable={editable}
                onEdit={() => setEditing(coupon)}
                onDelete={() => destroy(coupon)}
              />
            ))}
          </div>
        </>
      )}

      <CouponDialog
        open={editing !== null}
        initial={editing === "new" ? null : editing}
        currency={currency}
        pending={save.isPending}
        error={save.error?.message}
        onClose={() => {
          save.reset();
          setEditing(null);
        }}
        onSubmit={(input) => save.mutate(input, { onSuccess: () => setEditing(null) })}
      />
    </div>
  );
}

function CouponTicket({
  coupon,
  status,
  currency,
  editable,
  onEdit,
  onDelete,
}: {
  coupon: Coupon;
  status: CouponStatus;
  currency: string | null;
  editable: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("coupons");
  const format = useFormatter();
  const money = useMoneyFormat();
  const [copied, setCopied] = useState(false);
  const live = status === "live" || status === "scheduled";

  const amount = coupon.kind === "PERCENT" ? format.number(coupon.value / 100, { style: "percent" }) : money(coupon.value, currency);
  const usage = coupon.maxUses ? Math.min(1, coupon.usedCount / coupon.maxUses) : null;
  const day = (value: string) => format.dateTime(new Date(value), { day: "numeric", month: "short" });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
    }
  };

  return (
    <article className="group relative flex overflow-hidden rounded-2xl border bg-card shadow-xs transition-shadow hover:shadow-md">
      <div
        className={cn(
          "relative flex w-28 shrink-0 flex-col items-center justify-center gap-1 px-2 text-center sm:w-32",
          live ? "bg-gradient-to-br from-primary to-primary/75 text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        <span className="text-[1.65rem] font-bold leading-[1.4] tracking-tight tabular-nums">{amount}</span>
        <span className="text-xs font-medium opacity-85">{t("discount")}</span>
      </div>

      <span aria-hidden="true" className="relative w-0 border-s border-dashed">
        <span className="absolute -top-2.5 -start-2.5 size-5 rounded-full border bg-background" />
        <span className="absolute -bottom-2.5 -start-2.5 size-5 rounded-full border bg-background" />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 ps-5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={copy}
            title={t("copy")}
            className="flex min-w-0 items-center gap-2 rounded-lg border border-dashed bg-muted/40 px-2.5 py-1 font-mono text-sm font-semibold tracking-wider transition-colors hover:border-primary/50 hover:bg-primary/5"
          >
            <span dir="ltr" className="truncate">
              {coupon.code}
            </span>
            {copied ? (
              <IconCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <IconCopy className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="sr-only">{copied ? t("copied") : t("copy")}</span>
          </button>
          <Badge variant={STATUS_BADGE[status]}>{t(`status.${status}`)}</Badge>
        </div>

        <p className="truncate text-xs text-muted-foreground">
          {coupon.offers.length ? coupon.offers.map((offer) => offer.title).join(" · ") : t("allOffers")}
        </p>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{t("used")}</span>
            <span className="font-medium tabular-nums">
              {coupon.maxUses
                ? t("usedOf", { used: coupon.usedCount, max: coupon.maxUses })
                : t("usedCount", { used: coupon.usedCount })}
            </span>
          </div>
          {usage !== null && (
            <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className={cn("block h-full rounded-full transition-[width] duration-500", usage >= 1 ? "bg-warning" : "bg-primary")}
                style={{ width: `${usage * 100}%` }}
              />
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t pt-3">
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <IconCalendarEvent className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {coupon.endsAt
                ? t("until", { date: day(coupon.endsAt) })
                : coupon.startsAt && status === "scheduled"
                  ? t("from", { date: day(coupon.startsAt) })
                  : t("noEnd")}
            </span>
          </p>

          {coupon.revenueMinor > 0 && (
            <p className="text-xs font-medium text-success tabular-nums">{t("brought", { amount: money(coupon.revenueMinor, currency) })}</p>
          )}

          {editable && (
            <div className="flex gap-1.5">
              <Button size="icon-sm" variant="outline" aria-label={t("edit")} onClick={onEdit}>
                <IconPencil />
              </Button>
              <Button size="icon-sm" variant="destructive" aria-label={t("delete")} onClick={onDelete}>
                <IconTrash />
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
