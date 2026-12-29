"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconCoins } from "@easy-edu/icons";
import { cn } from "cn";

import { WALLET_PATH } from "@/components/features/billing/billing-gate";
import { BuyPackDialog } from "@/components/features/billing/buy-pack-dialog";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useAtlasCredits, usePlatformSubscription } from "@/hooks/billing/use-billing";
import { platformHref } from "@/lib/utils/platform-path";

const LOW_RATIO = 0.1;

export function AtlasCreditsBar() {
  const t = useTranslations("assistant.credits");
  const format = useFormatter();
  const { subdomain } = usePlatform();
  const credits = useAtlasCredits();
  const subscription = usePlatformSubscription();
  const [buying, setBuying] = useState(false);

  const data = credits.data;
  if (!data) return null;

  const unlimited = data.remaining === null;
  const remaining = data.remaining ?? 0;
  const low = !unlimited && data.limit > 0 && remaining <= data.limit * LOW_RATIO;
  const canBuy = !unlimited && data.limit !== 0 && subscription.data?.isOwner === true && subscription.data.active;
  const monthLeft = data.limit > 0 ? Math.max(0, data.limit - data.used) / data.limit : null;

  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b bg-sidebar px-4 text-xs">
      <IconCoins className="size-4 shrink-0 text-icon" aria-hidden="true" />
      <p className="min-w-0 truncate text-muted-foreground">
        {unlimited ? (
          t("unlimited")
        ) : (
          <>
            <span className={cn("font-semibold tabular-nums", remaining === 0 ? "text-destructive" : low ? "text-warning" : "text-foreground")}>
              {format.number(remaining)}
            </span>{" "}
            {t("left")}
          </>
        )}
      </p>
      <span className="min-w-6 flex-1">
        {!unlimited && monthLeft !== null && (
          <span aria-hidden="true" className="block h-1 max-w-24 overflow-hidden rounded-full bg-muted">
            <span
              className={cn("block h-full rounded-full transition-[width] duration-500", remaining === 0 ? "bg-destructive" : low ? "bg-warning" : "bg-primary")}
              style={{ width: `${Math.round(monthLeft * 100)}%` }}
            />
          </span>
        )}
      </span>
      {canBuy && (
        <button
          type="button"
          onClick={() => setBuying(true)}
          className="h-6 shrink-0 rounded-md px-2 font-medium text-primary outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t("topUp")}
        </button>
      )}

      <BuyPackDialog
        entitlement={buying ? "atlas_credits" : null}
        label={{ ar: t("label"), en: t("label") }}
        walletHref={platformHref(subdomain, WALLET_PATH)}
        onClose={() => setBuying(false)}
      />
    </div>
  );
}
