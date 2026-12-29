import type { EnumKey, MeetingProvider } from "@academyos/enums";

export type MeetingProviderKey = EnumKey<typeof MeetingProvider>;

export const MEETING_SLUG: Record<MeetingProviderKey, string> = { ZOOM: "zoom", GOOGLE_MEET: "google-meet" };

export const meetingProviderOfSlug = (slug: string): MeetingProviderKey | null =>
  (Object.keys(MEETING_SLUG) as MeetingProviderKey[]).find((key) => MEETING_SLUG[key] === slug) ?? null;
