"use client";

import { useEffect, useRef, useState } from "react";
import { getSession, signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { IconAlertTriangle } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { getOrCreateDeviceId } from "@/lib/utils/device";

export function SupportHandoff() {
  const t = useTranslations("support");
  const started = useRef(false);
  const [failure, setFailure] = useState<"missing" | "failed" | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("code");
    window.history.replaceState(null, "", window.location.pathname);

    void (async () => {
      if (!code) return setFailure("missing");

      const result = await signIn("credentials", { action: "impersonate", code, deviceId: getOrCreateDeviceId(), redirect: false });
      if (!result || result.error) return setFailure("failed");

      const session = await getSession();
      window.location.assign(session?.supportPlatform ? `/platform/${session.supportPlatform}` : HOME_ROUTE);
    })();
  }, []);

  return (
    <main className="grid min-h-svh place-items-center bg-background p-6">
      {failure ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconBadge icon={IconAlertTriangle} size="lg" />
          <p className="font-medium">{t("failedTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t(failure)}</p>
        </div>
      ) : (
        <p className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
          <Spinner />
          {t("opening")}
        </p>
      )}
    </main>
  );
}
