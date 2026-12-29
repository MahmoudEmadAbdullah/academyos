import { MeetingProvider } from '@academyos/enums';

export interface MeetingTokens {
  accessToken: string;
  refreshToken: string | null;
  expiresInSec: number;
  scope?: string;
}

export interface MeetingIdentity {
  id: string;
  email: string | null;
  name: string | null;
  freeTier: boolean | null;
}

export interface MeetingFields {
  title: string;
  startsAt: Date;
  durationMin: number;
  notes?: string | null;
}

export interface CreatedMeeting {
  externalId: string;
  joinUrl: string;
}

export class MeetingApiError extends Error {
  constructor(
    message: string,
    readonly auth = false,
    readonly gone = false,
  ) {
    super(message);
  }
}

export interface MeetingProviderClient {
  readonly key: MeetingProvider;
  configured(): boolean;
  authorizeUrl(state: string, redirectUri: string): string;
  exchangeCode(code: string, redirectUri: string): Promise<MeetingTokens>;
  refresh(refreshToken: string): Promise<MeetingTokens>;
  identity(tokens: MeetingTokens): Promise<MeetingIdentity>;
  create(accessToken: string, fields: MeetingFields): Promise<CreatedMeeting>;
  update(accessToken: string, externalId: string, fields: MeetingFields): Promise<void>;
  remove(accessToken: string, externalId: string): Promise<void>;
  revoke(token: string): Promise<void>;
}

export async function requestJson<T>(
  url: string,
  init: { method?: string; headers?: Record<string, string>; body?: string | URLSearchParams; label: string },
): Promise<{ status: number; body: T | null }> {
  const res = await fetch(url, {
    method: init.method ?? 'GET',
    headers: init.headers,
    body: init.body,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  let body: T | null = null;
  if (text) {
    try {
      body = JSON.parse(text) as T;
    } catch {
      body = null;
    }
  }
  return { status: res.status, body };
}
