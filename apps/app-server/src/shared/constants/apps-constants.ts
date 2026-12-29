import { AppCategory, MeetingProvider, PlatformAction } from '@academyos/enums';

export const MEETING_OAUTH_ROUTE = 'apps/meetings';

export const MEETING_OAUTH_STATE_TTL_MS = 15 * 60_000;

export const MEETING_FREE_LIMIT_MIN: Readonly<Record<MeetingProvider, number>> = {
  [MeetingProvider.ZOOM]: 40,
  [MeetingProvider.GOOGLE_MEET]: 60,
};

export const MEETING_TIMEZONE = 'Africa/Cairo';

export const MEETING_POPUP_RETURN_PATH = '/meeting-connected';

export const APP_CATEGORY_ACCESS: Readonly<Record<AppCategory, { read: PlatformAction; write: PlatformAction }>> = {
  [AppCategory.PAYMENTS]: { read: PlatformAction.PLATFORM_PAYMENTS_WRITE, write: PlatformAction.PLATFORM_PAYMENTS_WRITE },
  [AppCategory.MESSAGING]: { read: PlatformAction.PLATFORM_WHATSAPP_READ, write: PlatformAction.PLATFORM_WHATSAPP_WRITE },
  [AppCategory.MEETINGS]: { read: PlatformAction.PLATFORM_SCHEDULE_READ, write: PlatformAction.PLATFORM_SCHEDULE_WRITE },
};
