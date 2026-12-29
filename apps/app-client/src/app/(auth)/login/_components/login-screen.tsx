"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconArrowRight } from "@easy-edu/icons";

import type { PublicAccount } from "@/lib/types/saved-account";

import { AccountChooser } from "./account-chooser";
import { LoginForm } from "./login-form";

export function LoginScreen({ accounts: initial }: { accounts: PublicAccount[] }) {
  const t = useTranslations("auth");
  const [accounts, setAccounts] = useState(initial);
  const [mode, setMode] = useState<"choose" | "form">(initial.length ? "choose" : "form");
  const [expired, setExpired] = useState<PublicAccount | null>(null);

  if (mode === "choose" && accounts.length) {
    return (
      <div className="space-y-7">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">{t("chooseAccount")}</h1>
          <p className="text-sm text-muted-foreground">{t("chooseAccountSubtitle")}</p>
        </header>

        <AccountChooser
          accounts={accounts}
          onNeedPassword={(account) => {
            setExpired(account);
            setMode("form");
          }}
          onUseAnother={() => {
            setExpired(null);
            setMode("form");
          }}
          onRemoved={(id) => setAccounts((list) => list.filter((account) => account.id !== id))}
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header className="space-y-2">
        {accounts.length > 0 && (
          <button
            type="button"
            onClick={() => setMode("choose")}
            className="mb-2 flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:underline"
          >
            <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
            {t("backToAccounts")}
          </button>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{t("loginTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("loginSubtitle")}</p>
      </header>

      <LoginForm
        key={expired?.id ?? "new"}
        defaultEmail={expired?.identifier.includes("@") ? expired.identifier : undefined}
        notice={expired ? t("sessionEndedEnterPassword", { name: expired.name }) : undefined}
      />
    </div>
  );
}
