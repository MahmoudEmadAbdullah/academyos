export enum MeetingProvider {
  ZOOM = 'zoom',
  GOOGLE_MEET = 'google_meet',
}

export enum MeetingConnectionStatus {
  CONNECTED = 'connected',
  BROKEN = 'broken',
}

export enum MeetingErrorCode {
  NOT_CONFIGURED = 'MEETING_APP_NOT_CONFIGURED',
  NOT_CONNECTED = 'MEETING_APP_NOT_CONNECTED',
  BROKEN = 'MEETING_APP_BROKEN',
  CREATE_FAILED = 'MEETING_CREATE_FAILED',
}

export enum AppCategory {
  PAYMENTS = 'payments',
  MESSAGING = 'messaging',
  MEETINGS = 'meetings',
}

export enum AppState {
  INSTALLED = 'installed',
  BROKEN = 'broken',
  AVAILABLE = 'available',
  UNAVAILABLE = 'unavailable',
}
