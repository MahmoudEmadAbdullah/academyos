"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DateRange } from "@/components/custom/date-range-filter";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  AssistantMessageStatus,
  AtlasBanKind as AtlasBanKindEnum,
  EnumKey,
  EnumValue,
} from "@academyos/enums";
import { ATLAS_CONVERSATION_STATES as CONVERSATION_STATES } from "@academyos/constants";

export { CONVERSATION_STATES };

const ATLAS_OVERVIEW = `
  query AtlasOverview($from: String, $to: String, $includeInternal: Boolean) {
    atlasOverview(from: $from, to: $to, includeInternal: $includeInternal) {
      days
      metrics { key total previous series }
      costUsd previousCostUsd
      pricing { inputPerM outputPerM }
      activePlatforms activeUsers
      models { model tokens costUsd }
      topPlatforms { platform { _id name subdomain } conversations messages tokens costUsd }
      internalPlatforms internalUsers
    }
  }
`;

const CONVERSATION_FIELDS = `_id title platform { _id name subdomain } user { _id fullname } messageCount totalTokens costUsd lastMessageAt createdAt deleted`;

const ATLAS_CONVERSATIONS = `
  query AtlasConversations($input: AdminFindAtlasConversationsInput) {
    atlasConversations(input: $input) {
      data { ${CONVERSATION_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

const ATLAS_CONVERSATION = `
  query AtlasConversation($id: ID!) {
    atlasConversation(id: $id) {
      truncated
      conversation { ${CONVERSATION_FIELDS} }
      messages { _id role content status aiModel totalTokens costUsd createdAt toolCalls { name durationMs ok error } }
    }
  }
`;

const ATLAS_BANS = `query AtlasBans { atlasBans { bans { _id kind target targetName targetHint reason bannedByName createdAt } } }`;
const BAN_CANDIDATES = `query AtlasBanCandidates($kind: AdminAtlasBanKind!, $search: String) { atlasBanCandidates(kind: $kind, search: $search) { candidates { _id name hint banned } } }`;
const DELETE_CONVERSATION = `mutation DeleteAtlasConversation($id: ID!) { deleteAtlasConversation(id: $id) { success message } }`;
const BAN = `mutation BanFromAtlas($input: AdminBanFromAtlasInput!) { banFromAtlas(input: $input) { success message ban { _id } } }`;
const UNBAN = `mutation UnbanFromAtlas($id: ID!) { unbanFromAtlas(id: $id) { success message } }`;

type Metric = { key: string; total: number; previous: number; series: number[] };
type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
export type AtlasPlatform = { _id: string; name: string; subdomain: string };

export type AtlasOverview = {
  days: string[];
  tokens: Metric;
  promptTokens: Metric;
  completionTokens: Metric;
  messages: Metric;
  conversations: Metric;
  costUsd: number | null;
  previousCostUsd: number | null;
  pricing: { inputPerM: number; outputPerM: number } | null;
  activePlatforms: number;
  activeUsers: number;
  models: { model: string; tokens: number; costUsd: number | null }[];
  topPlatforms: { platform: AtlasPlatform | null; conversations: number; messages: number; tokens: number; costUsd: number | null }[];
  internalPlatforms: number;
  internalUsers: number;
};

export type AtlasConversation = {
  _id: string;
  title: string;
  platform: AtlasPlatform | null;
  user: { _id: string; fullname: string };
  messageCount: number;
  totalTokens: number;
  costUsd: number | null;
  lastMessageAt: string;
  createdAt: string | null;
  deleted: boolean;
};

export type AtlasMessage = {
  _id: string;
  role: "user" | "assistant";
  content: string;
  status: EnumValue<typeof AssistantMessageStatus> | null;
  aiModel: string | null;
  totalTokens: number | null;
  costUsd: number | null;
  createdAt: string | null;
  toolCalls: { name: string; durationMs: number | null; ok: boolean; error: string | null }[];
};

export type AtlasBanKind = EnumKey<typeof AtlasBanKindEnum>;
export type AtlasBan = {
  _id: string;
  kind: AtlasBanKind;
  target: string;
  targetName: string;
  targetHint: string | null;
  reason: string;
  bannedByName: string;
  createdAt: string | null;
};

export type ConversationState = (typeof CONVERSATION_STATES)[number];
export const CONVERSATIONS_PAGE_SIZE = 20;

const EMPTY: Metric = { key: "", total: 0, previous: 0, series: [] };

export function useAtlasOverview(range: DateRange, includeInternal: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["atlas", "overview", range.from, range.to, includeInternal],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ atlasOverview: Omit<AtlasOverview, "tokens" | "promptTokens" | "completionTokens" | "messages" | "conversations"> & { metrics: Metric[] } }>({
        query: ATLAS_OVERVIEW,
        variables: { from: range.from || undefined, to: range.to || undefined, includeInternal },
      }).then(({ atlasOverview: data }): AtlasOverview => {
        const metric = (key: string) => data.metrics.find((entry) => entry.key === key) ?? EMPTY;
        return {
          ...data,
          tokens: metric("tokens"),
          promptTokens: metric("promptTokens"),
          completionTokens: metric("completionTokens"),
          messages: metric("messages"),
          conversations: metric("conversations"),
        };
      }),
  });
}

export function useAtlasConversations(page: number, state: ConversationState | null, search: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["atlas", "conversations", page, state, search],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ atlasConversations: { data: AtlasConversation[]; pagination: Pagination } }>({
        query: ATLAS_CONVERSATIONS,
        variables: { input: { page, limit: CONVERSATIONS_PAGE_SIZE, state: state ?? undefined, search: search || undefined } },
      }).then((data) => data.atlasConversations),
  });
}

export function useAtlasConversation(id: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["atlas", "conversation", id],
    queryFn: () =>
      fetchQuery<{ atlasConversation: { truncated: boolean; conversation: AtlasConversation; messages: AtlasMessage[] } }>({
        query: ATLAS_CONVERSATION,
        variables: { id },
      }).then((data) => data.atlasConversation),
  });
}

export function useAtlasBans() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["atlas", "bans"],
    queryFn: () => fetchQuery<{ atlasBans: { bans: AtlasBan[] } }>({ query: ATLAS_BANS }).then((data) => data.atlasBans.bans),
  });
}

export type AtlasBanCandidate = { _id: string; name: string; hint: string | null; banned: boolean };

export function useAtlasBanCandidates(kind: AtlasBanKind, search: string, enabled = true) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["atlas", "ban-candidates", kind, search],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ atlasBanCandidates: { candidates: AtlasBanCandidate[] } }>({ query: BAN_CANDIDATES, variables: { kind, search: search || undefined } }).then(
        (data) => data.atlasBanCandidates.candidates,
      ),
  });
}

export function useAtlasActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["atlas"] });
  return {
    removeConversation: useMutation({ mutationFn: (id: string) => fetchQuery({ query: DELETE_CONVERSATION, variables: { id } }), onSuccess }),
    ban: useMutation({ mutationFn: (input: { kind: AtlasBanKind; target: string; reason: string }) => fetchQuery({ query: BAN, variables: { input } }), onSuccess }),
    unban: useMutation({ mutationFn: (id: string) => fetchQuery({ query: UNBAN, variables: { id } }), onSuccess }),
  };
}
