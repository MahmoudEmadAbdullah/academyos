"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconChevronLeft, IconDotsVertical, IconPlus, IconTrash } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { HOME_ROUTE, REMOVE_ACCOUNT_ROUTE } from "@/lib/constants/auth.constant";
import type { PublicAccount } from "@/lib/types/saved-account";
import { authMessageFor, decodeLoginCode } from "@/lib/utils/auth-errors";
import { getOrCreateDeviceId, readDeviceName } from "@/lib/utils/device";

export function AccountChooser({
  accounts,
  onNeedPassword,
  onUseAnother,
  onRemoved,
}: {
  accounts: PublicAccount[];
  onNeedPassword: (account: PublicAccount) => void;
  onUseAnother: () => void;
  onRemoved: (id: string) => void;
}) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const enter = async (account: PublicAccount) => {
    setPending(account.id);
    setError(null);
    const result = await signIn("credentials", {
      action: "switch",
      accountId: account.id,
      deviceId: getOrCreateDeviceId(),
      deviceName: readDeviceName(),
      redirect: false,
    });

    if (!result || result.error) {
      const { code } = decodeLoginCode(result?.code);
      setPending(null);
      if (code === "NETWORK_ERROR") setError(authMessageFor(code));
      else onNeedPassword(account);
      return;
    }

    router.push(HOME_ROUTE);
    router.refresh();
  };

  const remove = async (account: PublicAccount) => {
    setPending(account.id);
    setError(null);
    const response = await fetch(REMOVE_ACCOUNT_ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: account.id }),
    }).catch(() => null);
    setPending(null);
    if (response?.ok) onRemoved(account.id);
    else setError(authMessageFor("NETWORK_ERROR"));
  };

  return (
    <div className="space-y-4">
      <ul className="space-y-2.5">
        {accounts.map((account) => {
          const busy = pending === account.id;
          return (
            <li
              key={account.id}
              className="group relative flex items-center rounded-2xl border bg-card transition-[border-color,box-shadow] focus-within:border-ring hover:border-primary/40 hover:shadow-sm"
            >
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => enter(account)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 text-start outline-none disabled:opacity-60"
              >
                <UserAvatar name={account.name} src={account.image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{account.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    <LtrText>{account.identifier}</LtrText>
                  </span>
                </span>
                {busy ? (
                  <Spinner className="size-4 text-muted-foreground" />
                ) : (
                  <IconChevronLeft
                    className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 ltr:rotate-180"
                    aria-hidden="true"
                  />
                )}
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("accountOptions", { name: account.name })}
                  disabled={pending !== null}
                  className="me-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <IconDotsVertical className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-44">
                  <DropdownMenuItem variant="destructive" onClick={() => remove(account)}>
                    <IconTrash />
                    {t("removeFromDevice")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>

      {error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <button
        type="button"
        disabled={pending !== null}
        onClick={onUseAnother}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed p-3 text-sm font-medium text-primary outline-none transition-colors hover:border-primary/50 hover:bg-secondary/50 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      >
        <IconPlus className="size-4" aria-hidden="true" />
        {t("useAnotherAccount")}
      </button>
    </div>
  );
}
