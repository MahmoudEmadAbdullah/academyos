"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertCircle, IconCircleCheck, IconWallet } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { type LocalizedText, pick } from "@/hooks/billing/billing.types";
import { useBuyQuotaPack, useQuotaPacks, useWallet } from "@/hooks/billing/use-billing";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { walletTopUpHref } from "@/lib/utils/return-path";
import { usePlatform } from "@/components/providers/components/platform.provider";

export function BuyPackDialog({
  entitlement,
  label,
  walletHref,
  onClose,
}: {
  entitlement: string | null;
  label: LocalizedText | null;
  walletHref: string;
  onClose: () => void;
}) {
  const t = useTranslations("billing.packs");
  const locale = useLocale();
  const money = useMoneyFormat();
  const open = Boolean(entitlement);
  const packs = useQuotaPacks(open);
  const wallet = useWallet();
  const buy = useBuyQuotaPack();
  const pathname = usePathname();
  const { platform } = usePlatform();

  const currency = wallet.data?.currency ?? "EGP";
  const balance = wallet.data?.balanceMinor ?? 0;
  const list = (packs.data ?? []).filter((pack) => pack.entitlement === entitlement);
  const baseUnit = Math.max(...list.map((pack) => pack.priceMinor / pack.amount), 1);

  const close = () => {
    buy.reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-lg">
        {buy.isSuccess ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <IconCircleCheck className="size-9 text-success" aria-hidden="true" />
            <DialogTitle className="text-lg font-semibold">{t("done", { added: buy.data.added })}</DialogTitle>
            <Button className="mt-2" onClick={close}>
              {t("close")}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader className="gap-1">
              <DialogTitle className="text-lg font-semibold">{t("title", { label: pick(label, locale) })}</DialogTitle>
              <DialogDescription>{t("hint")}</DialogDescription>
            </DialogHeader>

            <p className="flex items-center gap-2 rounded-2xl bg-secondary/60 px-4 py-3 text-sm">
              <IconBadge icon={IconWallet} />
              <span className="text-muted-foreground">{t("walletBalance")}</span>
              <span className="ms-auto font-semibold tabular-nums">{money(balance, currency)}</span>
            </p>

            {packs.isPending ? (
              <Skeleton className="h-40 rounded-2xl" />
            ) : list.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-14 text-center">
                <IconBadge icon={IconWallet} size="lg" />
                <p className="max-w-sm text-sm text-muted-foreground">{t("empty")}</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {list.map((pack) => {
                  const short = Math.max(0, pack.priceMinor - balance);
                  const busy = buy.isPending && buy.variables === pack.key;
                  const saving = Math.round((1 - pack.priceMinor / pack.amount / baseUnit) * 100);
                  return (
                    <li key={pack.key} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card p-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {pick(pack.name, locale)}
                          {saving > 0 && (
                            <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                              {t("save", { percent: saving })}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums">{money(pack.priceMinor, currency)}</p>
                      </div>
                      {short > 0 ? (
                        <Button nativeButton={false} render={<Link href={walletTopUpHref(walletHref, { topup: String(short), pack: pack.key, platform: platform._id }, pathname)} onClick={close} />}>
                          {t("topUp", { amount: money(short, currency) })}
                        </Button>
                      ) : (
                        <Button disabled={buy.isPending} onClick={() => buy.mutate(pack.key)}>
                          {busy && <Spinner />}
                          {busy ? t("buying") : t("buy")}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {buy.error && (
              <Alert variant="destructive">
                <IconAlertCircle />
                <AlertDescription>{buy.error.message}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t("close")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
