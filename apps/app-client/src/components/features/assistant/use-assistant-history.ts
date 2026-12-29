"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import DELETE_ASSISTANT_CONVERSATION from "./_graphql/mutations/delete-assistant-conversation";
import ASSISTANT_CONVERSATION_MESSAGES from "./_graphql/queries/assistant-conversation-messages";
import ASSISTANT_CONVERSATIONS from "./_graphql/queries/assistant-conversations";
import STOP_ASSISTANT_RUN from "./_graphql/mutations/stop-assistant-run";
import type { AssistantMessageStatus, EnumValue } from "@academyos/enums";

export type AssistantConversation = {
  _id: string;
  title: string;
  lastMessageAt: string;
  messageCount: number;
};

export type StoredAssistantMessage = {
  _id: string;
  role: "user" | "assistant";
  content: string;
  status: EnumValue<typeof AssistantMessageStatus>;
  createdAt: string;
};

export type ActiveAssistantRun = { runId: string; lastSeq: number };

export const conversationsKey = (subdomain: string) => ["assistant-conversations", subdomain];

const HISTORY_LIMIT = 50;

export function useAssistantConversations(enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: conversationsKey(subdomain),
    enabled,
    queryFn: () =>
      fetchQuery<{ assistantConversations: { conversations: AssistantConversation[] } }>({
        query: ASSISTANT_CONVERSATIONS,
        variables: { limit: HISTORY_LIMIT },
      }).then((data) => data.assistantConversations.conversations),
  });
}

export function useLoadConversationMessages() {
  const fetchQuery = useFetch();

  return (conversation: string) =>
    fetchQuery<{ assistantConversationMessages: { messages: StoredAssistantMessage[]; activeRun: ActiveAssistantRun | null } }>({
      query: ASSISTANT_CONVERSATION_MESSAGES,
      variables: { conversation, limit: 200 },
    }).then((data) => data.assistantConversationMessages);
}

export function useStopAssistantRun() {
  const fetchQuery = useFetch();
  return (runId: string) =>
    fetchQuery<{ stopAssistantRun: { stopped: boolean } }>({ query: STOP_ASSISTANT_RUN, variables: { runId } }).then(
      (data) => data.stopAssistantRun.stopped,
    );
}

export function useDeleteAssistantConversation() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (conversation: string) =>
      fetchQuery({ query: DELETE_ASSISTANT_CONVERSATION, variables: { conversation } }),
    onMutate: async (conversation) => {
      const key = conversationsKey(subdomain);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<AssistantConversation[]>(key);
      queryClient.setQueryData<AssistantConversation[]>(key, (items) => items?.filter((item) => item._id !== conversation));
      return { previous };
    },
    onError: (_error, _conversation, context) => {
      if (context?.previous) queryClient.setQueryData(conversationsKey(subdomain), context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: conversationsKey(subdomain) }),
  });
}
