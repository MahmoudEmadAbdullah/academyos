"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCalendarTime, IconHourglassHigh, IconInfinity, IconPencil, IconPlus, IconTag, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";
import type { Offer } from "@/lib/types/commerce";

import { useOfferActions, useOffers } from "../../_hooks/use-offers";
import { OfferDialog } from "./offer-dialog";

export function OffersView() {
  const t = useTranslations("offers");
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_OFFERS_WRITE");
  const money = useMoneyFormat();
  const format = useFormatter();
  const formatDateTime = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });
  const confirm = useConfirm();
  const offers = useOffers();
  const { save, remove } = useOfferActions();
  const [editing, setEditing] = useState<Offer | "new" | null>(null);

  if (offers.isPending) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-48 rounded-xl" />
        ))}
      </div>
    );
  }

  if (offers.error || !offers.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => offers.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const { currency } = offers.data;
  const rows = offers.data.offers;

  const destroy = async (offer: Offer) => {
    const ok = await confirm({
      title: t("deleteTitle", { title: offer.title }),
      description: t("deleteHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) remove.mutate(offer._id);
  };

  const create = editable ? (
    <Button onClick={() => setEditing("new")}>
      <IconPlus data-icon="inline-start" />
      {t("new")}
    </Button>
  ) : null;

  return (
    <div className="space-y-5">
      {!currency && (
        <Alert variant="warning">
          <IconAlertTriangle />
          <AlertTitle>{t("currencyMissingTitle")}</AlertTitle>
          <AlertDescription>
            {t("currencyMissingHint")}{" "}
            <Link className="font-medium underline underline-offset-4" href={platformHref(subdomain, "/settings/general")}>
              {t("currencyMissingAction")}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <IconTag className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
          {create}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <Link href={platformHref(subdomain, "/payments/methods")} className="text-sm text-primary hover:underline">
              {t("methodsLink")}
            </Link>
            {create}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((offer) => (
              <article
                key={offer._id}
                className={cn(
                  "group flex flex-col gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary/30",
                  !offer.active && "opacity-60",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-semibold">{offer.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {offer.scope === "ALL"
                        ? t("scopeAll")
                        : offer.scope === "BUNDLE"
                          ? t("bundleSummary", { count: offer.courses.length })
                          : offer.course?.title}
                    </p>
                  </div>
                  <Badge variant={offer.active ? "success" : "muted"}>{t(offer.active ? "visible" : "hidden")}</Badge>
                </div>

                <div className="space-y-1">
                  {offer.currentPriceMinor < offer.priceMinor && offer.earlyEndsAt ? (
                    <>
                      <p className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-3xl font-bold tracking-tight tabular-nums">{money(offer.currentPriceMinor, currency)}</span>
                        <s className="text-sm text-muted-foreground tabular-nums">{money(offer.priceMinor, currency)}</s>
                      </p>
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                          <IconHourglassHigh className="size-3.5" />
                          {t("earlyUntil", { date: formatDateTime(offer.earlyEndsAt) })}
                        </span>
                        <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success tabular-nums">
                          {t("earlySave", { percent: Math.round((1 - offer.currentPriceMinor / offer.priceMinor) * 100) })}
                        </span>
                      </p>
                    </>
                  ) : (
                    <p className="text-3xl font-bold tracking-tight tabular-nums">{money(offer.priceMinor, currency)}</p>
                  )}
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    {offer.durationDays ? <IconCalendarTime className="size-4" /> : <IconInfinity className="size-4" />}
                    {offer.durationDays ? t("forDays", { count: offer.durationDays }) : t("lifetime")}
                  </p>
                </div>

                {editable && (
                  <div className="mt-auto flex gap-2 border-t pt-3">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(offer)}>
                      <IconPencil data-icon="inline-start" />
                      {t("edit")}
                    </Button>
                    <Button size="icon-sm" variant="destructive" aria-label={t("delete")} onClick={() => destroy(offer)}>
                      <IconTrash />
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}

      <OfferDialog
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
