"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { ClassSessionMode } from "./use-class-sessions";
import {
  CHECK_SCHEDULE_ENTRY,
  CREATE_SCHEDULE_TERM,
  DELETE_SCHEDULE_TERM,
  SCHEDULE_TERMS,
  DELETE_SCHEDULE_ENTRY,
  PUBLISH_SCHEDULE_BOARD,
  SAVE_SCHEDULE_BOARD,
  SAVE_SCHEDULE_ENTRY,
  SCHEDULE_BOARD,
} from "../_graphql/schedule-board";
import type { EnumKey, ScheduleBoardColorBy, ScheduleBoardStatus } from "@academyos/enums";

export type BoardIssueKind = "day" | "hours" | "break" | "step" | "room" | "instructor" | "group" | "capacity";

export type BoardIssue = {
  kind: BoardIssueKind;
  severity: "block" | "warn";
  otherId: string | null;
  otherTitle: string | null;
  otherWeekday: number | null;
  otherStart: string | null;
  otherDurationMin: number | null;
};

export type BoardSettings = {
  workDays: number[];
  dayStart: string;
  dayEnd: string;
  step: number;
  defaultDurationMin: number;
  gapMin: number;
  breaks: { start: string; end: string }[];
};

export type BoardEntry = {
  _id: string;
  weekday: number;
  start: string;
  durationMin: number;
  mode: ClassSessionMode;
  room: string | null;
  url: string | null;
  course: string | null;
  instructor: string | null;
  group: string | null;
  title: string;
  notes: string;
  once: string | null;
};

export type TermState = "upcoming" | "current" | "ended" | "undated";

export type ScheduleBoard = {
  _id: string;
  name: string;
  state: TermState;
  academicYear: string | null;
  readOnly: boolean;
  revision: number;
  status: EnumKey<typeof ScheduleBoardStatus>;
  dirty: boolean;
  version: number;
  startsOn: string | null;
  endsOn: string | null;
  holidays: string[];
  remind: boolean;
  colorBy: EnumKey<typeof ScheduleBoardColorBy>;
  publishedAt: string | null;
  settings: BoardSettings;
  entries: BoardEntry[];
  demand: BoardDemand[];
  problems: { entry: string; issues: BoardIssue[] }[];
};

export type BoardDemand = { course: string; group: string | null; sessions: number };

export type BoardEntryInput = {
  weekday: number;
  start: string;
  durationMin: number;
  mode: ClassSessionMode;
  room: string | null;
  url: string | null;
  course: string | null;
  instructor: string | null;
  group: string | null;
  title: string | null;
  notes: string | null;
  once: string | null;
};

export type BoardSuggestion = { weekday: number; start: string; room: string | null };

export const BOARD_STEPS = [15, 30, 45, 60] as const;
export const BOARD_GAPS = [0, 5, 10, 15] as const;
export const BOARD_MAX_BREAKS = 4;

export type ScheduleTerm = {
  _id: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  state: TermState;
  academicYear: string | null;
  status: EnumKey<typeof ScheduleBoardStatus>;
  dirty: boolean;
  publishedAt: string | null;
  entries: number;
  instructors: number;
  sessions: number;
  held: number;
};

export const TERM_NAME_MAX = 80;

const key = (subdomain: string, board: string | null) => ["schedule-board", subdomain, board ?? "current"];

export function useScheduleBoard(board: string | null, enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: key(subdomain, board),
    enabled,
    queryFn: () =>
      fetchQuery<{ scheduleBoard: { board: ScheduleBoard } }>({ query: SCHEDULE_BOARD, variables: { board } }).then((data) => data.scheduleBoard.board),
  });
}

export function useScheduleTerms(year: string | null = null, enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["schedule-terms", subdomain, year ?? "all"],
    enabled,
    queryFn: () =>
      fetchQuery<{ scheduleTerms: { terms: ScheduleTerm[]; years: string[] } }>({ query: SCHEDULE_TERMS, variables: { year } }).then(
        (data) => data.scheduleTerms,
      ),
  });
}

export type NewTermInput = { name: string; startsOn: string; endsOn: string; copyFrom: string | null };

export function useScheduleTermActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["schedule-terms", subdomain] });
  return {
    create: useMutation({
      mutationFn: (input: NewTermInput) =>
        fetchQuery<{ createScheduleTerm: { board: ScheduleBoard } }>({ query: CREATE_SCHEDULE_TERM, variables: { input } }).then(
          (data) => data.createScheduleTerm.board,
        ),
      onSuccess: (board) => {
        queryClient.setQueryData(key(subdomain, board._id), board);
        void refresh();
      },
    }),
    remove: useMutation({
      mutationFn: (board: string) => fetchQuery({ query: DELETE_SCHEDULE_TERM, variables: { board } }),
      onSuccess: () => {
        void refresh();
        void queryClient.invalidateQueries({ queryKey: ["schedule-board", subdomain] });
      },
    }),
  };
}

export function useScheduleBoardActions(board: ScheduleBoard | undefined) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const put = (next: ScheduleBoard) => {
    queryClient.setQueriesData<ScheduleBoard>({ queryKey: ["schedule-board", subdomain] }, (old) => (old?._id === next._id ? next : old));
    void queryClient.invalidateQueries({ queryKey: ["schedule-terms", subdomain] });
    void queryClient.invalidateQueries({ queryKey: ["class-sessions", subdomain] });
  };
  const reload = () => queryClient.invalidateQueries({ queryKey: ["schedule-board", subdomain] });

  return {
    reload,
    saveSettings: useMutation({
      mutationFn: (input: Partial<Pick<ScheduleBoard, "name" | "colorBy" | "startsOn" | "endsOn" | "holidays" | "remind" | "demand">> & { settings?: BoardSettings }) =>
        fetchQuery<{ saveScheduleBoard: { board: ScheduleBoard } }>({
          query: SAVE_SCHEDULE_BOARD,
          variables: { board: board!._id, revision: board!.revision, input },
        }).then((data) => data.saveScheduleBoard.board),
      onSuccess: put,
    }),
    saveEntry: useMutation({
      mutationFn: ({ entry, input, revision }: { entry: string | null; input: BoardEntryInput; revision?: number }) =>
        fetchQuery<{ saveScheduleEntry: { board: ScheduleBoard; warnings: BoardIssue[] } }>({
          query: SAVE_SCHEDULE_ENTRY,
          variables: { board: board!._id, revision: revision ?? board!.revision, entry, input },
        }).then((data) => data.saveScheduleEntry),
      onSuccess: (data) => put(data.board),
    }),
    deleteEntry: useMutation({
      mutationFn: (entry: string) =>
        fetchQuery<{ deleteScheduleEntry: { board: ScheduleBoard } }>({
          query: DELETE_SCHEDULE_ENTRY,
          variables: { board: board!._id, revision: board!.revision, entry },
        }).then((data) => data.deleteScheduleEntry.board),
      onSuccess: put,
    }),
    publish: useMutation({
      mutationFn: () =>
        fetchQuery<{ publishScheduleBoard: { board: ScheduleBoard; created: number; removed: number; message: string } }>({
          query: PUBLISH_SCHEDULE_BOARD,
          variables: { board: board!._id, revision: board!.revision },
        }).then((data) => data.publishScheduleBoard),
      onSuccess: (data) => put(data.board),
    }),
  };
}

export function useCheckEntry() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: ({ board, entry, input }: { board: string; entry: string | null; input: BoardEntryInput }) =>
      fetchQuery<{ checkScheduleEntry: { issues: BoardIssue[]; suggestions: BoardSuggestion[] } }>({
        query: CHECK_SCHEDULE_ENTRY,
        variables: { board, entry, input },
      }).then((data) => data.checkScheduleEntry),
  });
}
