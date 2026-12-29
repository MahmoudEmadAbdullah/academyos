"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";

import {
  MEETING_CONNECT_CHANNEL,
  MEETING_PROVIDER_PARAM,
  type MeetingConnectMessage,
  type MeetingConnectResult,
  type MeetingProvider,
} from "./use-meeting-apps";

export function useMeetingReturn(): { provider: MeetingProvider; result: MeetingConnectResult } | null {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const [shown, setShown] = useState(() => {
    const provider = MEETING_PROVIDER_PARAM[params.get("meeting") ?? ""];
    const raw = params.get("result");
    const result = (["connected", "denied", "failed", "expired"] as const).find((value) => value === raw);
    return provider && result ? { provider, result } : null;
  });

  useEffect(() => {
    if (params.has("meeting") || params.has("result")) router.replace(pathname, { scroll: false });
  }, [params, pathname, router]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(MEETING_CONNECT_CHANNEL);
    channel.onmessage = (event: MessageEvent<MeetingConnectMessage>) => {
      const data = event.data;
      if (data?.type !== "meeting-connect" || data.platform !== subdomain) return;
      setShown({ provider: data.provider, result: data.result });
      queryClient.invalidateQueries({ queryKey: ["meeting-apps", subdomain] });
      queryClient.invalidateQueries({ queryKey: ["platform-apps", subdomain] });
    };
    return () => channel.close();
  }, [queryClient, subdomain]);

  return shown;
}
