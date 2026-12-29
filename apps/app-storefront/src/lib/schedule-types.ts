import type {
  AttendanceStatus,
  ClassSessionMode,
  EnumKey,
  EnumValue,
  MeetingProvider as MeetingProviderEnum,
  ScheduleItemKind,
} from '@academyos/enums';

export type MeetingProvider = EnumKey<typeof MeetingProviderEnum>;

export interface ScheduleItem {
  kind: EnumKey<typeof ScheduleItemKind>;
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  courseTitle: string | null;
  instructorName?: string | null;
  mode: EnumKey<typeof ClassSessionMode> | null;
  url: string | null;
  meetingProvider: MeetingProvider | null;
  place: string | null;
  notes: string | null;
  cancelled: boolean;
  cancelReason: string | null;
  attendance: EnumValue<typeof AttendanceStatus> | null;
}

export const SCHEDULE_SLUG = '/account/schedule';

export const JOIN_LEAD_MS = 15 * 60_000;

export type SessionPhase = 'later' | 'soon' | 'live' | 'ended';

export interface SessionState {
  phase: SessionPhase;
  untilStart: number;
  untilEnd: number | null;
  progress: number | null;
}

export function sessionState(startsAt: string, endsAt: string | null, now: number): SessionState {
  const start = Date.parse(startsAt);
  const end = endsAt ? Date.parse(endsAt) : null;
  const untilStart = start - now;
  const untilEnd = end === null ? null : end - now;
  if (untilEnd !== null && untilEnd <= 0) return { phase: 'ended', untilStart, untilEnd, progress: 1 };
  if (untilStart <= 0) {
    const progress = end === null || end <= start ? null : Math.min(1, Math.max(0, (now - start) / (end - start)));
    return { phase: 'live', untilStart, untilEnd, progress };
  }
  return { phase: untilStart <= JOIN_LEAD_MS ? 'soon' : 'later', untilStart, untilEnd, progress: null };
}

export const MEETING_PROVIDER_NAME: Record<MeetingProvider, string> = { ZOOM: 'Zoom', GOOGLE_MEET: 'Google Meet' };
