"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { WhatsappSignupConfig, WhatsappSignupResult } from "./whatsapp-signup";
import type {
  EnumKey,
  GuardianMessageKind,
  WhatsappConnectionStatus,
  WhatsappTemplateStatus as WhatsappTemplateStatusEnum,
} from "@academyos/enums";

export type WhatsappTemplateStatus = EnumKey<typeof WhatsappTemplateStatusEnum>;

export type WhatsappConnection = {
  phone: string | null;
  verifiedName: string | null;
  coexistence: boolean;
  status: EnumKey<typeof WhatsappConnectionStatus>;
  lastCheckedAt: string | null;
  templates: { kind: EnumKey<typeof GuardianMessageKind>; language: string; status: WhatsappTemplateStatus; rejectedReason: string | null }[];
};

export type WhatsappState = { signup: WhatsappSignupConfig | null; connection: WhatsappConnection | null };

const STATE_FIELDS = `
  signup { appId configId graphVersion }
  connection {
    phone verifiedName coexistence status lastCheckedAt
    templates { kind language status rejectedReason }
  }
`;

const PLATFORM_WHATSAPP = `
  query PlatformWhatsapp {
    platformWhatsapp { success data { ${STATE_FIELDS} } }
  }
`;
const CONNECT_WHATSAPP = `
  mutation ConnectWhatsapp($input: ApiConnectWhatsappInput!) {
    connectWhatsapp(input: $input) { success data { ${STATE_FIELDS} } }
  }
`;
const REFRESH_WHATSAPP = `
  mutation RefreshWhatsapp {
    refreshWhatsapp { success data { ${STATE_FIELDS} } }
  }
`;
const DISCONNECT_WHATSAPP = `
  mutation DisconnectWhatsapp {
    disconnectWhatsapp { success data { ${STATE_FIELDS} } }
  }
`;

const key = (subdomain: string) => ["platform-whatsapp", subdomain];

export function usePlatformWhatsapp({ enabled = true }: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: key(subdomain),
    enabled,
    queryFn: () =>
      fetchQuery<{ platformWhatsapp: { data: WhatsappState } }>({ query: PLATFORM_WHATSAPP }).then((data) => data.platformWhatsapp.data),
  });
}

export function useWhatsappActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const save = (state: WhatsappState) => {
    queryClient.setQueryData(key(subdomain), state);
    queryClient.invalidateQueries({ queryKey: ["platform-apps", subdomain] });
  };

  return {
    connect: useMutation({
      mutationFn: (input: WhatsappSignupResult) =>
        fetchQuery<{ connectWhatsapp: { data: WhatsappState } }>({ query: CONNECT_WHATSAPP, variables: { input } }).then(
          (data) => data.connectWhatsapp.data,
        ),
      onSuccess: save,
    }),
    refresh: useMutation({
      mutationFn: () =>
        fetchQuery<{ refreshWhatsapp: { data: WhatsappState } }>({ query: REFRESH_WHATSAPP }).then((data) => data.refreshWhatsapp.data),
      onSuccess: save,
    }),
    disconnect: useMutation({
      mutationFn: () =>
        fetchQuery<{ disconnectWhatsapp: { data: WhatsappState } }>({ query: DISCONNECT_WHATSAPP }).then((data) => data.disconnectWhatsapp.data),
      onSuccess: save,
    }),
  };
}
