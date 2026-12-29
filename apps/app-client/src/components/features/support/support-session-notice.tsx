"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useTranslations } from "next-intl";
import { IconShieldLock } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { LOGIN_ROUTE } from "@/lib/constants/auth.constant";

export function SupportSessionNotice({ expiresAt }: { expiresAt: number | null }) {
  const t = useTranslations("support");
  const [now, setNow] = useState(() => Date.now());
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const minutes = expiresAt ? Math.max(0, Math.floor((expiresAt - now) / 60_000)) : null;

  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-warning/30 bg-warning/12 px-4 py-2 text-sm text-foreground">
      <IconShieldLock className="size-5 shrink-0 text-warning" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{t("bar")}</span>
        {minutes !== null && <span className="ms-2 text-muted-foreground">{t("remaining", { minutes })}</span>}
      </p>
      <Button
        size="sm"
        variant="outline"
        disabled={ending}
        onClick={() => {
          setEnding(true);
          void signOut({ redirectTo: LOGIN_ROUTE });
        }}
      >
        {t("end")}
      </Button>
    </div>
  );
}
