"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { ClassSessionMode } from "./use-class-sessions";
import {
  ROOMS,
  DELETE_SCHEDULE_TEMPLATE,
  PREVIEW_SCHEDULE_TEMPLATE,
  PUBLISH_SCHEDULE_TEMPLATE,
  SAVE_ROOMS,
  SAVE_SCHEDULE_TEMPLATE,
  SCHEDULE_TEMPLATES,
} from "../_graphql/schedule-templates";
import type { EnumKey, ScheduleTemplateStatus } from "@academyos/enums";

export { ROOM_LIMITS } from "@academyos/constants";

export type ScheduleSlot = { weekday: number; start: string; durationMin: number };

export type ScheduleTemplate = {
  _id: string;
  title: string;
  notes: string;
  course: string | null;
  group: string | null;
  mode: ClassSessionMode;
  url: string | null;
  place: string | null;
  room: string | null;
  slots: ScheduleSlot[];
  startsOn: string;
  endsOn: string;
  holidays: string[];
  remind: boolean;
  status: EnumKey<typeof ScheduleTemplateStatus>;
  version: number;
  publishedAt: string | null;
};

export type SaveScheduleTemplateInput = Omit<ScheduleTemplate, "_id" | "status" | "version" | "publishedAt"> & { id?: string | null };

export type ScheduleConflict = { startsAt: string; kind: "room" | "group" | "course"; sessionId: string; sessionTitle: string };

export type TemplatePreview = { count: number; first: string | null; last: string | null; upcoming: string[]; conflicts: ScheduleConflict[] };

export type Room = { _id: string; name: string; capacity: number | null };

export type RoomInput = { id?: string | null; name: string; capacity: number | null };

export const TEMPLATE_LIMITS = { title: 120, slots: 14, holidays: 60 } as const;

export function useScheduleTemplates() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["schedule-templates", subdomain],
    queryFn: () =>
      fetchQuery<{ scheduleTemplates: { templates: ScheduleTemplate[] } }>({ query: SCHEDULE_TEMPLATES }).then(
        (data) => data.scheduleTemplates.templates,
      ),
  });
}

export function useTemplatePreview(id: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["schedule-template-preview", subdomain, id],
    enabled: Boolean(id),
    queryFn: () =>
      fetchQuery<{ previewScheduleTemplate: TemplatePreview }>({ query: PREVIEW_SCHEDULE_TEMPLATE, variables: { id } }).then(
        (data) => data.previewScheduleTemplate,
      ),
  });
}

export function useScheduleTemplateActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () =>
    Promise.all(
      ["schedule-templates", "schedule-template-preview", "class-sessions"].map((key) => queryClient.invalidateQueries({ queryKey: [key, subdomain] })),
    );

  return {
    save: useMutation({
      mutationFn: (input: SaveScheduleTemplateInput) =>
        fetchQuery<{ saveScheduleTemplate: { template: ScheduleTemplate } }>({ query: SAVE_SCHEDULE_TEMPLATE, variables: { input } }).then(
          (data) => data.saveScheduleTemplate.template,
        ),
      onSuccess: refresh,
    }),
    publish: useMutation({
      mutationFn: (id: string) =>
        fetchQuery<{ publishScheduleTemplate: { message: string; created: number; conflicts: ScheduleConflict[] } }>({
          query: PUBLISH_SCHEDULE_TEMPLATE,
          variables: { id },
        }).then((data) => data.publishScheduleTemplate),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: DELETE_SCHEDULE_TEMPLATE, variables: { id } }),
      onSuccess: refresh,
    }),
  };
}

export function useRooms(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["rooms", subdomain],
    enabled,
    queryFn: () => fetchQuery<{ rooms: { rooms: Room[] } }>({ query: ROOMS }).then((data) => data.rooms.rooms),
  });
}

export function useSaveRooms() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (rooms: RoomInput[]) =>
      fetchQuery<{ saveRooms: { rooms: Room[] } }>({ query: SAVE_ROOMS, variables: { input: { rooms } } }).then((data) => data.saveRooms.rooms),
    onSuccess: (rooms) => queryClient.setQueryData(["rooms", subdomain], rooms),
  });
}
