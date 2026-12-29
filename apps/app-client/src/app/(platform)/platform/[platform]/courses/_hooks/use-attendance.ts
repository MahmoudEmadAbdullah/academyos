"use client";

import type { TuitionFlag } from "../../payments/_components/tuition/tuition-flag";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import { ATTENDANCE_CODE, ATTENDANCE_DESK, ATTENDANCE_OVERVIEW, ATTENDANCE_SHEET, SESSION_ATTENDANCE, SET_ATTENDANCE } from "../_graphql/attendance";
import type {
  AttendanceSource,
  AttendanceStatus as AttendanceStatusEnum,
  ClassSessionMode,
  ClassSessionStatus,
  EnumKey,
} from "@academyos/enums";
import { ATTENDANCE_OPEN_BEFORE_MIN } from "@academyos/constants";

export const ATTENDANCE_OPEN_BEFORE_MS = ATTENDANCE_OPEN_BEFORE_MIN * 60_000;

export type AttendanceStatus = EnumKey<typeof AttendanceStatusEnum>;
export type AttendanceState = "present" | "late" | "absent" | "excused" | "not_started" | "pending" | "cancelled" | "unmarked";
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["PRESENT", "LATE", "ABSENT", "EXCUSED"];

export type AttendanceSession = {
  _id: string;
  title: string;
  startsAt: string;
  durationMin: number;
  mode: EnumKey<typeof ClassSessionMode>;
  place: string | null;
  status: EnumKey<typeof ClassSessionStatus>;
  cancelReason: string | null;
  course: { _id: string; name: string; extra: string | null } | null;
  group: { _id: string; name: string; extra: string | null } | null;
  instructor: { _id: string; name: string } | null;
};

export type AttendanceCounts = { present: number; late: number; absent: number; excused: number; unmarked: number };

export type AttendanceRow = {
  student: string;
  name: string;
  phone: string | null;
  studentCode: string | null;
  status: AttendanceStatus | null;
  state: AttendanceState;
  lateMinutes: number;
  checkedInAt: string | null;
  source: EnumKey<typeof AttendanceSource> | null;
  edited: boolean;
  expected: boolean;
  tuition: TuitionFlag | null;
};

export type SessionAttendance = {
  tuitionCurrency: string | null;
  opened: boolean;
  closed: boolean;
  session: AttendanceSession;
  counts: AttendanceCounts;
  rows: AttendanceRow[];
};

export function useSessionAttendance(sessionId: string, live: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["session-attendance", subdomain, sessionId],
    queryFn: () =>
      fetchQuery<{ sessionAttendance: SessionAttendance }>({ query: SESSION_ATTENDANCE, variables: { session: sessionId } }).then(
        (data) => data.sessionAttendance,
      ),
    refetchInterval: live ? 5_000 : false,
  });
}

export function useAttendanceCode(sessionId: string, enabled: boolean) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["attendance-code", subdomain, sessionId],
    enabled,
    queryFn: () =>
      fetchQuery<{ attendanceCode: { url: string; svg: string; expiresAt: string; refreshSec: number } }>({
        query: ATTENDANCE_CODE,
        variables: { session: sessionId },
      }).then((data) => data.attendanceCode),
    refetchInterval: (query) => (query.state.data?.refreshSec ?? 20) * 1000,
    refetchIntervalInBackground: true,
    retry: false,
  });
}

export function useSetAttendance(sessionId: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (variables: { students: string[]; status: AttendanceStatus; reason?: string | null }) =>
      fetchQuery({
        query: SET_ATTENDANCE,
        variables: { session: sessionId, students: variables.students, status: variables.status, reason: variables.reason || null },
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["session-attendance", subdomain, sessionId] }),
        queryClient.invalidateQueries({ queryKey: ["attendance-overview", subdomain] }),
        queryClient.invalidateQueries({ queryKey: ["attendance-desk", subdomain] }),
        queryClient.invalidateQueries({ queryKey: ["attendance-sheet", subdomain] }),
      ]),
  });
}

export type AttendanceOverviewRow = { present: number; late: number; absent: number; excused: number; closed: boolean; session: AttendanceSession };

export function useAttendanceOverview(range: { from: string; to: string }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["attendance-overview", subdomain, range.from, range.to],
    queryFn: () =>
      fetchQuery<{ attendanceOverview: { rows: AttendanceOverviewRow[] } }>({ query: ATTENDANCE_OVERVIEW, variables: range }).then(
        (data) => data.attendanceOverview.rows,
      ),
  });
}

export type DeskPhase = "cancelled" | "later" | "open" | "ended";

export type AttendanceDeskRow = {
  phase: DeskPhase;
  attendance: "none" | "open" | "closed";
  present: number;
  late: number;
  absent: number;
  excused: number;
  hasRoster: boolean;
  session: AttendanceSession;
};

export type AttendanceDesk = { day: string; enabled: boolean; sessions: AttendanceDeskRow[]; missing: AttendanceDeskRow[] };

export function useAttendanceDesk(day: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["attendance-desk", subdomain, day ?? "today"],
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: () => fetchQuery<{ attendanceDesk: AttendanceDesk }>({ query: ATTENDANCE_DESK, variables: { day } }).then((data) => data.attendanceDesk),
  });
}

export type SheetState = "present" | "late" | "absent" | "excused" | "unmarked" | "pending" | "not_started";

export type SheetSession = {
  _id: string;
  title: string;
  startsAt: string;
  durationMin: number;
  course: string | null;
  courseTitle: string | null;
  group: string | null;
  groupName: string | null;
  instructorName: string | null;
  closed: boolean;
};

export type SheetCell = { session: string; state: SheetState; lateMinutes: number };

export type SheetStudent = {
  id: string;
  name: string;
  code: string | null;
  groups: string[];
  guardianName: string | null;
  present: number;
  late: number;
  absent: number;
  excused: number;
  unmarked: number;
  rate: number | null;
  cells: SheetCell[];
};

export type AttendanceSheet = { truncated: boolean; sessions: SheetSession[]; students: SheetStudent[] };

export type SheetFilter = { from: string; to: string; course: string | null; group: string | null; student: string | null };

export function useAttendanceSheet(filter: SheetFilter, enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["attendance-sheet", subdomain, filter],
    enabled,
    queryFn: () => fetchQuery<{ attendanceSheet: AttendanceSheet }>({ query: ATTENDANCE_SHEET, variables: { input: filter } }).then((data) => data.attendanceSheet),
  });
}

export function summarizeCells(cells: SheetCell[]) {
  const counts = { present: 0, late: 0, absent: 0, excused: 0, unmarked: 0 };
  for (const cell of cells) {
    if (cell.state in counts) counts[cell.state as keyof typeof counts] += 1;
  }
  const counted = counts.present + counts.late + counts.absent;
  return { ...counts, rate: counted ? (counts.present + counts.late) / counted : null };
}
