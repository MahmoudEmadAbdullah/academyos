"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import {
  CONTACT_MESSAGE_STATUSES as CONTACT_STATUSES,
  SUPPORT_CHANNEL_KINDS as CHANNEL_KINDS,
} from "@academyos/constants";

export { SUPPORT_CARD_KINDS as CARD_KINDS } from "@academyos/constants";

export { CHANNEL_KINDS, CONTACT_STATUSES };

const MESSAGE_FIELDS = `_id name email phone message status locale note handledAt createdAt handledBy { _id name }`;

const CONTACT_MESSAGES = `
  query ContactMessages($input: AdminFindContactMessagesInput) {
    contactMessages(input: $input) {
      data { ${MESSAGE_FIELDS} }
      counts { all new read replied archived }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;
const UPDATE_MESSAGE = `mutation UpdateContactMessage($input: AdminUpdateContactMessageInput!) { updateContactMessage(input: $input) { success message contactMessage { ${MESSAGE_FIELDS} } } }`;
const DELETE_MESSAGE = `mutation DeleteContactMessage($id: ID!) { deleteContactMessage(id: $id) { success message } }`;

const SUPPORT_CHANNELS = `query SupportChannels { supportChannels { channels { _id kind label { ar en } value valueEn order active createdAt } } }`;
const SAVE_CHANNEL = `mutation SaveSupportChannel($input: AdminSaveSupportChannelInput!) { saveSupportChannel(input: $input) { success message channel { _id } } }`;
const DELETE_CHANNEL = `mutation DeleteSupportChannel($id: ID!) { deleteSupportChannel(id: $id) { success message } }`;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];
export const STATUS_BADGE: Record<ContactStatus, "default" | "warning" | "success" | "muted"> = { new: "warning", read: "default", replied: "success", archived: "muted" };

export type ChannelKind = (typeof CHANNEL_KINDS)[number];

export type ContactMessage = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: ContactStatus;
  locale: string;
  note: string | null;
  handledAt: string | null;
  createdAt: string | null;
  handledBy: { _id: string; name: string } | null;
};

export type SupportChannel = {
  _id: string;
  kind: ChannelKind;
  label: { ar: string; en: string } | null;
  value: string;
  valueEn: string | null;
  order: number;
  active: boolean;
  createdAt: string | null;
};

export type SupportChannelInput = {
  id?: string;
  kind: ChannelKind;
  label: { ar: string; en: string } | null;
  value: string;
  valueEn: string | null;
  order: number;
  active: boolean;
};

type Counts = Record<"all" | ContactStatus, number>;
type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const MESSAGES_PAGE_SIZE = 20;

export function useContactMessages(page: number, status: ContactStatus | null, search: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["support", "messages", page, status, search],
    queryFn: () =>
      fetchQuery<{ contactMessages: { data: ContactMessage[]; counts: Counts; pagination: Pagination } }>({
        query: CONTACT_MESSAGES,
        variables: { input: { page, limit: MESSAGES_PAGE_SIZE, status: status ?? undefined, search: search || undefined } },
      }).then((data) => data.contactMessages),
    placeholderData: (previous) => previous,
  });
}

export function useContactMessageActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["support"] });
  return {
    update: useMutation({
      mutationFn: (input: { id: string; status?: ContactStatus; note?: string }) =>
        fetchQuery<{ updateContactMessage: { contactMessage: ContactMessage } }>({ query: UPDATE_MESSAGE, variables: { input } }).then((data) => data.updateContactMessage.contactMessage),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (id: string) => fetchQuery({ query: DELETE_MESSAGE, variables: { id } }), onSuccess }),
  };
}

export function useSupportChannels() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["support", "channels"],
    queryFn: () => fetchQuery<{ supportChannels: { channels: SupportChannel[] } }>({ query: SUPPORT_CHANNELS }).then((data) => data.supportChannels.channels),
  });
}

export function useSupportChannelActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["support", "channels"] });
  return {
    save: useMutation({ mutationFn: (input: SupportChannelInput) => fetchQuery({ query: SAVE_CHANNEL, variables: { input } }), onSuccess }),
    remove: useMutation({ mutationFn: (id: string) => fetchQuery({ query: DELETE_CHANNEL, variables: { id } }), onSuccess }),
  };
}

export function channelHref(channel: Pick<SupportChannel, "kind" | "value">): string {
  switch (channel.kind) {
    case "phone":
      return `tel:${channel.value}`;
    case "whatsapp":
      return `https://wa.me/${channel.value.replace(/\D/g, "")}`;
    case "email":
      return `mailto:${channel.value}`;
    case "address":
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(channel.value)}`;
    default:
      return channel.value;
  }
}
