import { Injectable } from '@nestjs/common';
import { MEETING_TIMEZONE } from 'src/shared/constants';
import { zoomStartTime } from '../utils/meeting-oauth.util';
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

const oauthBase = () => (process.env.ZOOM_OAUTH_BASE || 'https://zoom.us').replace(/\/+$/, '');
const apiBase = () => (process.env.ZOOM_API_BASE || 'https://api.zoom.us/v2').replace(/\/+$/, '');

type ZoomToken = { access_token?: string; refresh_token?: string; expires_in?: number; error?: string; reason?: string };
type ZoomError = { code?: number; message?: string };

const AUTH_CODES = new Set([124, 4711, 4700]);

@Injectable()
export class ZoomMeetingProvider implements MeetingProviderClient {
  readonly key = MeetingProvider.ZOOM;

  configured(): boolean {
    return Boolean(process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET);
  }

  authorizeUrl(state: string, redirectUri: string): string {
    const query = new URLSearchParams({ response_type: 'code', client_id: process.env.ZOOM_CLIENT_ID ?? '', redirect_uri: redirectUri, state });
    return `${oauthBase()}/oauth/authorize?${query}`;
  }

  exchangeCode(code: string, redirectUri: string): Promise<MeetingTokens> {
    return this.token(new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri }));
  }

  refresh(refreshToken: string): Promise<MeetingTokens> {
    return this.token(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }));
  }

  async identity(tokens: MeetingTokens): Promise<MeetingIdentity> {
    const me = await this.api<{ id?: string; email?: string; display_name?: string; first_name?: string; last_name?: string; type?: number }>(
      tokens.accessToken,
      'GET',
      '/users/me',
    );
    if (!me?.id) throw new MeetingApiError('zoom: no user id');
    const name = me.display_name || [me.first_name, me.last_name].filter(Boolean).join(' ') || null;
    return { id: me.id, email: me.email ?? null, name, freeTier: me.type === undefined ? null : me.type === 1 };
  }

  async create(accessToken: string, fields: MeetingFields): Promise<CreatedMeeting> {
    const meeting = await this.api<{ id?: number | string; join_url?: string }>(accessToken, 'POST', '/users/me/meetings', {
      ...this.body(fields),
      settings: {
        join_before_host: false,
        waiting_room: true,
        mute_upon_entry: true,
        host_video: true,
        participant_video: false,
      },
    });
    if (!meeting?.id || !meeting.join_url) throw new MeetingApiError('zoom: meeting without id or join_url');
    return { externalId: String(meeting.id), joinUrl: meeting.join_url };
  }

  async update(accessToken: string, externalId: string, fields: MeetingFields): Promise<void> {
    await this.api(accessToken, 'PATCH', `/meetings/${encodeURIComponent(externalId)}`, this.body(fields));
  }

  async remove(accessToken: string, externalId: string): Promise<void> {
    try {
      await this.api(accessToken, 'DELETE', `/meetings/${encodeURIComponent(externalId)}`);
    } catch (error) {
      if (error instanceof MeetingApiError && error.gone) return;
      throw error;
    }
  }

  async revoke(token: string): Promise<void> {
    await requestJson(`${oauthBase()}/oauth/revoke?${new URLSearchParams({ token })}`, {
      method: 'POST',
      headers: { authorization: this.basic() },
      label: 'zoom revoke',
    });
  }

  private body(fields: MeetingFields) {
    return {
      topic: fields.title.slice(0, 200),
      type: 2,
      start_time: zoomStartTime(fields.startsAt),
      timezone: MEETING_TIMEZONE,
      duration: fields.durationMin,
      agenda: (fields.notes ?? '').slice(0, 2000) || undefined,
    };
  }

  private basic(): string {
    return `Basic ${Buffer.from(`${process.env.ZOOM_CLIENT_ID ?? ''}:${process.env.ZOOM_CLIENT_SECRET ?? ''}`).toString('base64')}`;
  }

  private async token(form: URLSearchParams): Promise<MeetingTokens> {
    const { status, body } = await requestJson<ZoomToken>(`${oauthBase()}/oauth/token`, {
      method: 'POST',
      headers: { authorization: this.basic(), 'content-type': 'application/x-www-form-urlencoded' },
      body: form,
      label: 'zoom token',
    });
    if (status >= 400 || !body?.access_token) {
      throw new MeetingApiError(`zoom token ${status} ${body?.reason ?? body?.error ?? ''}`.trim(), status === 400 || status === 401);
    }
    return { accessToken: body.access_token, refreshToken: body.refresh_token ?? null, expiresInSec: body.expires_in ?? 3600 };
  }

  private async api<T>(accessToken: string, method: string, path: string, payload?: unknown): Promise<T | null> {
    const { status, body } = await requestJson<T & ZoomError>(`${apiBase()}${path}`, {
      method,
      headers: { authorization: `Bearer ${accessToken}`, ...(payload ? { 'content-type': 'application/json' } : {}) },
      body: payload ? JSON.stringify(payload) : undefined,
      label: `zoom ${method} ${path}`,
    });
    if (status >= 400) {
      const code = body?.code ?? 0;
      throw new MeetingApiError(`zoom ${status} ${code} ${body?.message ?? ''}`.trim(), status === 401 || AUTH_CODES.has(code), status === 404 || code === 3001);
    }
    return body;
  }
}
