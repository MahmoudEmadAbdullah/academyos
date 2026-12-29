import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export interface WhatsAppTemplate {
  to: string;
  name: string;
  language: 'ar' | 'en';
  params: string[];
}

export interface WhatsAppSender {
  phoneNumberId: string;
  token: string;
}

export interface WhatsAppPhone {
  id: string;
  displayPhone: string | null;
  verifiedName: string | null;
}

export interface WhatsAppTemplateState {
  name: string;
  language: string;
  status: string;
  rejectedReason: string | null;
}

export class WhatsAppApiError extends Error {
  constructor(
    message: string,
    readonly auth: boolean,
  ) {
    super(message);
  }
}

const graphVersion = (): string => process.env.WHATSAPP_GRAPH_VERSION || 'v26.0';

const graphUrl = (path: string): string => `${process.env.WHATSAPP_API_BASE || 'https://graph.facebook.com'}/${graphVersion()}/${path}`;

const AUTH_ERROR_CODES = new Set([190, 200]);

async function graph<T>(path: string, token: string | null, init?: { method: string; body?: unknown }): Promise<T> {
  const res = await fetch(graphUrl(path), {
    method: init?.method ?? 'GET',
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => null)) as (T & { error?: { message?: string; code?: number } }) | null;
  if (!res.ok || !body || body.error) {
    throw new WhatsAppApiError(body?.error?.message ?? `whatsapp ${res.status}`, AUTH_ERROR_CODES.has(body?.error?.code ?? 0));
  }
  return body;
}

@Injectable()
export class WhatsAppCloudService {
  configured(): boolean {
    return Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TOKEN);
  }

  signupConfig(): { appId: string; configId: string; graphVersion: string } | null {
    const appId = process.env.WHATSAPP_APP_ID;
    const configId = process.env.WHATSAPP_SIGNUP_CONFIG_ID;
    if (!appId || !configId || !process.env.WHATSAPP_APP_SECRET) return null;
    return { appId, configId, graphVersion: graphVersion() };
  }

  isOwnNumber(phoneNumberId: string): boolean {
    return phoneNumberId === process.env.WHATSAPP_PHONE_NUMBER_ID;
  }

  async sendTemplate(input: WhatsAppTemplate, sender?: WhatsAppSender): Promise<{ id: string }> {
    const body = await graph<{ messages?: Array<{ id?: string }> }>(
      `${sender?.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      sender?.token ?? process.env.WHATSAPP_TOKEN ?? null,
      {
        method: 'POST',
        body: {
          messaging_product: 'whatsapp',
          to: input.to,
          type: 'template',
          template: {
            name: input.name,
            language: { code: input.language },
            components: [{ type: 'body', parameters: input.params.map((text) => ({ type: 'text', text: text.slice(0, 900) })) }],
          },
        },
      },
    );
    const id = body.messages?.[0]?.id;
    if (!id) throw new WhatsAppApiError('whatsapp: no message id', false);
    return { id };
  }

  async exchangeCode(code: string): Promise<string> {
    const query = new URLSearchParams({
      client_id: process.env.WHATSAPP_APP_ID ?? '',
      client_secret: process.env.WHATSAPP_APP_SECRET ?? '',
      code,
    });
    const body = await graph<{ access_token?: string }>(`oauth/access_token?${query.toString()}`, null);
    if (!body.access_token) throw new WhatsAppApiError('whatsapp: no access token', false);
    return body.access_token;
  }

  async phoneNumbers(wabaId: string, token: string): Promise<WhatsAppPhone[]> {
    const body = await graph<{ data?: Array<{ id: string; display_phone_number?: string; verified_name?: string }> }>(
      `${encodeURIComponent(wabaId)}/phone_numbers?fields=id,display_phone_number,verified_name&limit=100`,
      token,
    );
    return (body.data ?? []).map((row) => ({
      id: row.id,
      displayPhone: row.display_phone_number ?? null,
      verifiedName: row.verified_name ?? null,
    }));
  }

  async subscribeApp(wabaId: string, token: string): Promise<void> {
    await graph(`${encodeURIComponent(wabaId)}/subscribed_apps`, token, { method: 'POST' });
  }

  async unsubscribeApp(wabaId: string, token: string): Promise<void> {
    await graph(`${encodeURIComponent(wabaId)}/subscribed_apps`, token, { method: 'DELETE' });
  }

  async registerPhone(phoneNumberId: string, token: string, pin: string): Promise<void> {
    await graph(`${encodeURIComponent(phoneNumberId)}/register`, token, {
      method: 'POST',
      body: { messaging_product: 'whatsapp', pin },
    });
  }

  async createTemplate(
    wabaId: string,
    token: string,
    template: { name: string; language: string; body: string; example: string[] },
  ): Promise<void> {
    await graph(`${encodeURIComponent(wabaId)}/message_templates`, token, {
      method: 'POST',
      body: {
        name: template.name,
        language: template.language,
        category: 'UTILITY',
        components: [{ type: 'BODY', text: template.body, example: { body_text: [template.example] } }],
      },
    });
  }

  async templates(wabaId: string, token: string): Promise<WhatsAppTemplateState[]> {
    const body = await graph<{ data?: Array<{ name: string; language: string; status: string; rejected_reason?: string }> }>(
      `${encodeURIComponent(wabaId)}/message_templates?fields=name,language,status,rejected_reason&limit=100`,
      token,
    );
    return (body.data ?? []).map((row) => ({
      name: row.name,
      language: row.language,
      status: row.status,
      rejectedReason: row.rejected_reason ?? null,
    }));
  }

  verifySignature(rawBody: string | null, header: string | undefined): boolean {
    const secret = process.env.WHATSAPP_APP_SECRET;
    if (!secret || !rawBody || !header?.startsWith('sha256=')) return false;
    const expected = Buffer.from(`sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`);
    const given = Buffer.from(header);
    return expected.length === given.length && timingSafeEqual(expected, given);
  }

  verifyToken(token: string | undefined): boolean {
    const expected = process.env.WHATSAPP_VERIFY_TOKEN;
    return Boolean(expected && token && expected === token);
  }
}
