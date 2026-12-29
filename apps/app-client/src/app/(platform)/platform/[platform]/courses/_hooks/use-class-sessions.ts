"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { MeetingProvider } from "../../apps/_hooks/use-meeting-apps";

import CLASS_SESSIONS from "../_graphql/queries/class-sessions";
import SAVE_CLASS_SESSION from "../_graphql/mutations/save-class-session";
import DELETE_CLASS_SESSION from "../_graphql/mutations/delete-class-session";
import { CANCEL_CLASS_SESSION, RESCHEDULE_CLASS_SESSION, RESTORE_CLASS_SESSION } from "../_graphql/mutations/class-session-status";
import type {
  ClassSessionMode as ClassSessionModeEnum,
  ClassSessionStatus,
  EnumKey,
} from "@academyos/enums";

export { CLASS_SESSION_LIMITS as SESSION_LIMITS } from "@academyos/constants";

export type ClassSessionMode = EnumKey<typeof ClassSessionModeEnum>;

export type ClassSession = {
  _id: string;
  title: string;
  notes: string;
  course: { _id: string; name: string; extra: string | null } | null;
  group: { _id: string; name: string; extra: string | null } | null;
  startsAt: string;
  durationMin: number;
  mode: ClassSessionMode;
  url: string | null;
  meetingProvider: MeetingProvider | null;
  place: string | null;
  repeating: boolean;
  remind: boolean;
  remindedAt: string | null;
  status: EnumKey<typeof ClassSessionStatus>;
  cancelReason: string | null;
  template: string | null;
  exception: boolean;
  rescheduledFrom: string | null;
  room: string | null;
};

export type SaveClassSessionInput = {
  id?: string | null;
  title: string;
  notes: string | null;
  course: string | null;
  group: string | null;
  startsAt: string;
  durationMin: number;
  mode: ClassSessionMode;
  url: string | null;
  meetingProvider: MeetingProvider | null;
  place: string | null;
  remind: boolean;
  repeatWeeks?: number | null;
};

export function useClassSessions(range: { from: string; to: string }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["class-sessions", subdomain, range.from, range.to],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ classSessions: { sessions: ClassSession[] } }>({ query: CLASS_SESSIONS, variables: range }).then(
        (data) => data.classSessions.sessions,
      ),
  });
}

export function useClassSessionActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["class-sessions", subdomain] });

  return {
    save: useMutation({
      mutationFn: (input: SaveClassSessionInput) =>
        fetchQuery<{ saveClassSession: { count: number } }>({ query: SAVE_CLASS_SESSION, variables: { input } }).then(
          (data) => data.saveClassSession.count,
        ),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: ({ id, following }: { id: string; following: boolean }) =>
        fetchQuery({ query: DELETE_CLASS_SESSION, variables: { id, following } }),
      onSuccess,
    }),
    cancel: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => fetchQuery({ query: CANCEL_CLASS_SESSION, variables: { id, reason } }),
      onSuccess,
    }),
    restore: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: RESTORE_CLASS_SESSION, variables: { id } }),
      onSuccess,
    }),
    reschedule: useMutation({
      mutationFn: ({ id, startsAt, reason }: { id: string; startsAt: string; reason: string | null }) =>
        fetchQuery({ query: RESCHEDULE_CLASS_SESSION, variables: { id, startsAt, reason } }),
      onSuccess,
    }),
  };
}
