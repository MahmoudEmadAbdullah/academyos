"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  EnumKey,
  MeetingConnectionStatus,
  MeetingProvider as MeetingProviderEnum,
} from "@academyos/enums";

export type MeetingProvider = EnumKey<typeof MeetingProviderEnum>;

export const MEETING_PROVIDERS: MeetingProvider[] = ["ZOOM", "GOOGLE_MEET"];

export const MEETING_PROVIDER_PARAM: Record<string, MeetingProvider> = { zoom: "ZOOM", google_meet: "GOOGLE_MEET" };

export type MeetingConnectResult = "connected" | "denied" | "failed" | "expired";

export const MEETING_CONNECT_CHANNEL = "academyos-meeting-connect";

export type MeetingConnectMessage = { type: "meeting-connect"; provider: MeetingProvider; result: MeetingConnectResult; platform: string };

const POPUP_NAME = "academyos-meeting-connect";

export type MeetingConnection = {
  email: string | null;
  displayName: string | null;
  freeTier: boolean | null;
  status: EnumKey<typeof MeetingConnectionStatus>;
  connectedAt: string | null;
};

export type MeetingApp = {
  provider: MeetingProvider;
  available: boolean;
  freeLimitMin: number;
  connection: MeetingConnection | null;
};

const APP_FIELDS = `apps { provider available freeLimitMin connection { email displayName freeTier status connectedAt } }`;

const MEETING_APPS = `
  query MeetingApps {
    meetingApps { success ${APP_FIELDS} }
  }
`;
const START_CONNECT = `
  mutation StartMeetingAppConnect($provider: ApiMeetingProvider!, $popup: Boolean) {
    startMeetingAppConnect(provider: $provider, popup: $popup) { success url }
  }
`;
const DISCONNECT = `
  mutation DisconnectMeetingApp($provider: ApiMeetingProvider!) {
    disconnectMeetingApp(provider: $provider) { success ${APP_FIELDS} }
  }
`;

const key = (subdomain: string) => ["meeting-apps", subdomain];

export function useMeetingApps({ enabled = true }: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: key(subdomain),
    enabled,
    queryFn: () => fetchQuery<{ meetingApps: { apps: MeetingApp[] } }>({ query: MEETING_APPS }).then((data) => data.meetingApps.apps),
  });
}

export function useMeetingAppActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return {
    connect: useMutation({
      mutationFn: async ({ provider, popup }: { provider: MeetingProvider; popup: Window | null }) => {
        try {
          const url = await fetchQuery<{ startMeetingAppConnect: { url: string } }>({
            query: START_CONNECT,
            variables: { provider, popup: Boolean(popup) },
          }).then((data) => data.startMeetingAppConnect.url);
          if (!popup) window.location.assign(url);
          else if (!popup.closed) {
            popup.location.href = url;
            popup.focus();
          }
          return url;
        } catch (error) {
          popup?.close();
          throw error;
        }
      },
    }),
    disconnect: useMutation({
      mutationFn: (provider: MeetingProvider) =>
        fetchQuery<{ disconnectMeetingApp: { apps: MeetingApp[] } }>({ query: DISCONNECT, variables: { provider } }).then(
          (data) => data.disconnectMeetingApp.apps,
        ),
      onSuccess: (apps) => {
        queryClient.setQueryData(key(subdomain), apps);
        queryClient.invalidateQueries({ queryKey: ["platform-apps", subdomain] });
      },
    }),
  };
}

export function openMeetingPopup(): Window | null {
  const width = 560;
  const height = 720;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  try {
    return window.open("", POPUP_NAME, `popup,width=${width},height=${height},left=${left},top=${top}`);
  } catch {
    return null;
  }
}
