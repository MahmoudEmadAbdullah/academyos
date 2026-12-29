"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";

import {
  MEETING_CONNECT_CHANNEL,
  MEETING_PROVIDER_PARAM,
  type MeetingConnectMessage,
  type MeetingConnectResult,
} from "../(platform)/platform/[platform]/apps/_hooks/use-meeting-apps";

const RESULTS: MeetingConnectResult[] = ["connected", "denied", "failed", "expired"];

export function MeetingConnectedNotice() {
  const t = useTranslations("apps.meetings");
  const params = useSearchParams();
  const provider = MEETING_PROVIDER_PARAM[params.get("meeting") ?? ""];
  const result = RESULTS.find((value) => value === params.get("result")) ?? "failed";
  const platform = params.get("platform") ?? "";
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    if (provider && platform && typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(MEETING_CONNECT_CHANNEL);
      channel.postMessage({ type: "meeting-connect", provider, result, platform } satisfies MeetingConnectMessage);
      channel.close();
    }
    window.close();
    const timer = window.setTimeout(() => setStuck(true), 400);
    return () => window.clearTimeout(timer);
  }, [provider, platform, result]);

  const name = provider ? t(`${provider}.name`) : "";

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <div className="max-w-sm space-y-3 text-center">
        <h1 className="text-lg font-semibold">{t(`result.${result}.title`, { name })}</h1>
        <p className="text-sm text-muted-foreground">{t(`result.${result}.hint`)}</p>
        {stuck && (
          <>
            <p className="text-sm text-muted-foreground">{t("popupClose")}</p>
            <Button variant="outline" size="sm" onClick={() => window.close()}>
              {t("closeWindow")}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
