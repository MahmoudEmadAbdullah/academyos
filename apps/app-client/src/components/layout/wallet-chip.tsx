"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconEye, IconEyeOff, IconWallet } from "@easy-edu/icons";

import { WALLET_PATH } from "@/components/features/billing/billing-gate";
import { useWallet } from "@/hooks/billing/use-billing";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { WALLET_ROUTE } from "@/lib/constants/auth.constant";
import { platformFromPath, platformHref } from "@/lib/utils/platform-path";

const STORAGE_KEY = "academyos:wallet-visible";
const listeners = new Set<() => void>();

let memory: boolean | null = null;

const readVisible = (): boolean => {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const writeVisible = (visible: boolean) => {
  memory = visible;
  try {
    window.localStorage.setItem(STORAGE_KEY, visible ? "1" : "0");
  } catch {
  }
  listeners.forEach((notify) => notify());
};

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export function WalletChip() {
  const t = useTranslations("header");
  const pathname = usePathname();
  const money = useMoneyFormat();
  const wallet = useWallet();
  const visible = useSyncExternalStore(subscribe, readVisible, () => false);

  const platform = platformFromPath(pathname);
  const href = platform ? platformHref(platform, WALLET_PATH) : WALLET_ROUTE;
  const amount = wallet.data ? money(wallet.data.balanceMinor, wallet.data.currency) : "—";

  return (
    <div className="hidden h-9 shrink-0 items-center rounded-full bg-secondary/70 ps-1 pe-1 text-sm transition-colors hover:bg-secondary md:flex">
      <Link
        href={href}
        className="flex h-7 items-center gap-2 rounded-full ps-2 pe-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <IconWallet className="size-[18px] text-primary" aria-hidden="true" />
        <span className="text-muted-foreground">{t("wallet")}</span>
        <span className="min-w-12 font-semibold tabular-nums" aria-live="polite">
          {visible ? amount : <span aria-label={t("walletHidden")}>•••••</span>}
        </span>
      </Link>
      <button
        type="button"
        onClick={() => writeVisible(!visible)}
        aria-pressed={visible}
        aria-label={visible ? t("hideBalance") : t("showBalance")}
        className="grid size-7 place-items-center rounded-full text-primary outline-none transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {visible ? <IconEyeOff className="size-4" /> : <IconEye className="size-4" />}
      </button>
    </div>
  );
}
