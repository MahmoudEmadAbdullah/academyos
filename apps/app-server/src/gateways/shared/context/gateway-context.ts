import { Request, Response } from 'express';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { RELAY_IP_HEADER, RELAY_KEY_HEADER, resolveClientIp } from 'src/shared/utils/client-ip.util';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ClientType, UserRole } from '@academyos/enums';

export const CLIENT_HEADER = 'x-client';
export const PLATFORM_HEADER = 'x-platform';

export const PLATFORM_THEME_HEADER = 'x-platform-theme';

export interface AuthUser {
  _id: string;
  role: UserRole;
  sessionId: string;
  client: ClientType;
  impersonator?: string | null;
  impersonatedPlatform?: string | null;
}

export interface GatewayContext {
  req: Request;
  res: Response;
  user?: AuthUser;
  admin?: ResolvedAdminScopes;
  platform?: PlatformDocument;
  platformAccess?: ResolvedPlatformAccess;
  platformThemeId?: string | null;
  student?: StudentContext;
  guardian?: GuardianContext;
  client: ClientType;
  fingerprint: RequestFingerprint;
}

export interface GuardianContext {
  account: string;
  email: string;
  platform: string;
}

export interface StudentContext {
  account: string;
  platformAccount: string;
  platform: string;
  sessionId: string;
}

export interface GatewayClientPolicy {
  allowed: ClientType[];
  fallback: ClientType;
}

function resolveClient(req: Request, policy: GatewayClientPolicy): ClientType {
  const raw = req.headers[CLIENT_HEADER];
  const value = (Array.isArray(raw) ? raw[0] : raw) as ClientType | undefined;
  return value && policy.allowed.includes(value) ? value : policy.fallback;
}

function readFingerprint(req: Request): RequestFingerprint {
  return {
    ip: resolveClientIp({
      socketIp: req.ip,
      relayIp: req.headers[RELAY_IP_HEADER],
      relayKey: req.headers[RELAY_KEY_HEADER],
      secret: process.env.ACADEMYOS_RELAY_KEY,
    }),
    userAgent: req.headers['user-agent']?.slice(0, 512) || null,
  };
}

export const buildGatewayContext =
  (policy: GatewayClientPolicy) =>
  ({ req, res }: { req: Request; res: Response }): GatewayContext => ({
    req,
    res,
    client: resolveClient(req, policy),
    fingerprint: readFingerprint(req),
  });
