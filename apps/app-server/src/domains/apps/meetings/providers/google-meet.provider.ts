import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { MEETING_TIMEZONE } from 'src/shared/constants';
import {
  CreatedMeeting,
  MeetingApiError,
  MeetingFields,
  MeetingIdentity,
  MeetingProviderClient,
  MeetingTokens,
  requestJson,
} from './meeting-provider.types';
import { MeetingProvider } from '@academyos/enums';

const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const SCOPES = ['openid', 'email', 'profile', CALENDAR_SCOPE];

const authBase = () => (process.env.GOOGLE_MEET_AUTH_BASE || 'https://accounts.google.com').replace(/\/+$/, '');
const tokenBase = () => (process.env.GOOGLE_MEET_TOKEN_BASE || 'https://oauth2.googleapis.com').replace(/\/+$/, '');
const userinfoUrl = () => process.env.GOOGLE_MEET_USERINFO_URL || 'https://openidconnect.googleapis.com/v1/userinfo';
const calendarBase = () => (process.env.GOOGLE_MEET_CALENDAR_BASE || 'https://www.googleapis.com/calendar/v3').replace(/\/+$/, '');

type GoogleToken = { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error?: string };
type GoogleEvent = {
  id?: string;
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string }[]; createRequest?: { status?: { statusCode?: string } } };
  error?: { code?: number; message?: string; status?: string };
};

const meetLink = (event: GoogleEvent | null): string | null =>
  event?.hangoutLink ?? event?.conferenceData?.entryPoints?.find((point) => point.entryPointType === 'video')?.uri ?? null;

@Injectable()
export class GoogleMeetProvider implements MeetingProviderClient {
  readonly key = MeetingProvider.GOOGLE_MEET;

  configured(): boolean {
    return Boolean(process.env.GOOGLE_MEET_CLIENT_ID && process.env.GOOGLE_MEET_CLIENT_SECRET);
  }

  authorizeUrl(state: string, redirectUri: string): string {
    const query = new URLSearchParams({
      client_id: process.env.GOOGLE_MEET_CLIENT_ID ?? '',
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
    });
    return `${authBase()}/o/oauth2/v2/auth?${query}`;
  }

  exchangeCode(code: string, redirectUri: string): Promise<MeetingTokens> {
    return this.token(
      new URLSearchParams({
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        client_id: process.env.GOOGLE_MEET_CLIENT_ID ?? '',
        client_secret: process.env.GOOGLE_MEET_CLIENT_SECRET ?? '',
      }),
    );
  }

  refresh(refreshToken: string): Promise<MeetingTokens> {
    return this.token(
      new URLSearchParams({
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
        client_id: process.env.GOOGLE_MEET_CLIENT_ID ?? '',
        client_secret: process.env.GOOGLE_MEET_CLIENT_SECRET ?? '',
      }),
    );
  }

  async identity(tokens: MeetingTokens): Promise<MeetingIdentity> {
    if (tokens.scope !== undefined && !tokens.scope.split(' ').includes(CALENDAR_SCOPE)) {
      throw new MeetingApiError('google: calendar scope not granted', true);
    }
    const { status, body } = await requestJson<{ sub?: string; email?: string; name?: string; hd?: string }>(userinfoUrl(), {
      headers: { authorization: `Bearer ${tokens.accessToken}` },
      label: 'google userinfo',
    });
    if (status >= 400 || !body?.sub) throw new MeetingApiError(`google userinfo ${status}`, status === 401);
    return { id: body.sub, email: body.email ?? null, name: body.name ?? null, freeTier: !body.hd };
  }

  async create(accessToken: string, fields: MeetingFields): Promise<CreatedMeeting> {
    const created = await this.calendar<GoogleEvent>(accessToken, 'POST', '/calendars/primary/events?conferenceDataVersion=1&sendUpdates=none', {
      ...this.body(fields),
      conferenceData: { createRequest: { requestId: randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    });
    if (!created?.id) throw new MeetingApiError('google: event without id');

    let link = meetLink(created);
    for (let attempt = 0; !link && attempt < 4; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      link = meetLink(await this.calendar<GoogleEvent>(accessToken, 'GET', `/calendars/primary/events/${encodeURIComponent(created.id)}`));
    }
    if (!link) {
      await this.remove(accessToken, created.id).catch(() => undefined);
      throw new MeetingApiError('google: meet link was not created');
    }
    return { externalId: created.id, joinUrl: link };
  }

  async update(accessToken: string, externalId: string, fields: MeetingFields): Promise<void> {
    await this.calendar(accessToken, 'PATCH', `/calendars/primary/events/${encodeURIComponent(externalId)}?sendUpdates=none`, this.body(fields));
  }

  async remove(accessToken: string, externalId: string): Promise<void> {
    try {
      await this.calendar(accessToken, 'DELETE', `/calendars/primary/events/${encodeURIComponent(externalId)}?sendUpdates=none`);
    } catch (error) {
      if (error instanceof MeetingApiError && error.gone) return;
      throw error;
    }
  }

  async revoke(token: string): Promise<void> {
    await requestJson(`${tokenBase()}/revoke`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
      label: 'google revoke',
    });
  }

  private body(fields: MeetingFields) {
    const end = new Date(fields.startsAt.getTime() + fields.durationMin * 60_000);
    return {
      summary: fields.title,
      description: fields.notes || undefined,
      start: { dateTime: fields.startsAt.toISOString(), timeZone: MEETING_TIMEZONE },
      end: { dateTime: end.toISOString(), timeZone: MEETING_TIMEZONE },
      guestsCanSeeOtherGuests: false,
    };
  }

  private async token(form: URLSearchParams): Promise<MeetingTokens> {
    const { status, body } = await requestJson<GoogleToken>(`${tokenBase()}/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form,
      label: 'google token',
    });
    if (status >= 400 || !body?.access_token) {
      throw new MeetingApiError(`google token ${status} ${body?.error ?? ''}`.trim(), body?.error === 'invalid_grant' || status === 401);
    }
    return { accessToken: body.access_token, refreshToken: body.refresh_token ?? null, expiresInSec: body.expires_in ?? 3600, scope: body.scope };
  }

  private async calendar<T>(accessToken: string, method: string, path: string, payload?: unknown): Promise<T | null> {
    const { status, body } = await requestJson<T & GoogleEvent>(`${calendarBase()}${path}`, {
      method,
      headers: { authorization: `Bearer ${accessToken}`, ...(payload ? { 'content-type': 'application/json' } : {}) },
      body: payload ? JSON.stringify(payload) : undefined,
      label: `google ${method} ${path}`,
    });
    if (status >= 400) {
      throw new MeetingApiError(
        `google ${status} ${body?.error?.message ?? ''}`.trim(),
        status === 401 || body?.error?.status === 'PERMISSION_DENIED',
        status === 404 || status === 410,
      );
    }
    return body;
  }
}
