import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { MEETING_OAUTH_STATE_TTL_MS } from 'src/shared/constants';
import { MeetingProvider } from '@academyos/enums';

export interface MeetingOAuthState {
  provider: MeetingProvider;
  platform: string;
  subdomain: string;
  user: string;
  popup?: boolean;
  at: number;
}

const b64 = (value: Buffer | string) => Buffer.from(value).toString('base64url');
const sign = (body: string, secret: string) => createHmac('sha256', `meeting-oauth:${secret}`).update(body).digest('base64url');

export function signMeetingState(state: Omit<MeetingOAuthState, 'at'>, secret: string, now = Date.now()): string {
  const body = b64(JSON.stringify({ ...state, at: now, n: randomBytes(6).toString('base64url') }));
  return `${body}.${sign(body, secret)}`;
}

export function verifyMeetingState(token: string, provider: MeetingProvider, secret: string, now = Date.now()): MeetingOAuthState | null {
  const [body, signature] = (token ?? '').split('.');
  if (!body || !signature || !secret) return null;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  let state: MeetingOAuthState;
  try {
    state = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as MeetingOAuthState;
  } catch {
    return null;
  }
  if (state.provider !== provider) return null;
  if (!(typeof state.at === 'number' && now - state.at <= MEETING_OAUTH_STATE_TTL_MS && state.at <= now + 60_000)) return null;
  if (![state.platform, state.subdomain, state.user].every((value) => typeof value === 'string' && value)) return null;
  return { provider: state.provider, platform: state.platform, subdomain: state.subdomain, user: state.user, popup: state.popup === true, at: state.at };
}

export function verifyZoomSignature(rawBody: string | null, timestamp: string | undefined, signature: string | undefined, secret: string, now = Date.now()): boolean {
  if (!rawBody || !timestamp || !signature || !secret) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(now / 1000 - seconds) > 300) return false;
  const expected = Buffer.from(`v0=${createHmac('sha256', secret).update(`v0:${timestamp}:${rawBody}`).digest('hex')}`);
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function zoomUrlValidation(plainToken: string, secret: string): { plainToken: string; encryptedToken: string } {
  return { plainToken, encryptedToken: createHmac('sha256', secret).update(plainToken).digest('hex') };
}

export const zoomStartTime = (date: Date): string => date.toISOString().replace(/\.\d{3}Z$/, 'Z');
