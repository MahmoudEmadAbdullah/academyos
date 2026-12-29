import { AuthSessionDocument } from '../schemas/auth-session.schema';
import { ClientType, DevicePlatform, RefreshTransport } from '@academyos/enums';

export interface IssuedTokens {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshToken: string | null;
  refreshExpiresAt: Date | null;
  refreshTransport: RefreshTransport;
}

export interface SessionSummary {
  id: string;
  client: ClientType;
  deviceName?: string | null;
  platform?: DevicePlatform | null;
  absoluteExpiresAt: Date;
  impersonated: boolean;
}

export const toSessionSummary = (session: AuthSessionDocument): SessionSummary => ({
  id: String(session._id),
  client: session.client,
  deviceName: session.deviceName,
  platform: session.platform,
  absoluteExpiresAt: session.absoluteExpiresAt,
  impersonated: Boolean(session.impersonator),
});
