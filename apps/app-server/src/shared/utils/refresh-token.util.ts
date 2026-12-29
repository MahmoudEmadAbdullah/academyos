import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

export interface GeneratedRefreshToken {
  raw: string;
  secret: string;
}

export function generateRefreshToken(sessionId: string): GeneratedRefreshToken {
  const secret = randomBytes(32).toString('base64url');
  return { raw: `${sessionId}.${secret}`, secret };
}

export function successorRefreshToken(sessionId: string, previousSecret: string): GeneratedRefreshToken {
  const secret = createHmac('sha256', pepper()).update(`next:${previousSecret}`).digest('base64url');
  return { raw: `${sessionId}.${secret}`, secret };
}

const pepper = (): string => {
  const value = process.env.REFRESH_TOKEN_PEPPER;
  if (!value) throw new Error('REFRESH_TOKEN_PEPPER environment variable is not set');
  return value;
};

export function hashRefreshToken(secret: string): string {
  const pepper = process.env.REFRESH_TOKEN_PEPPER;
  if (!pepper) {
    throw new Error('REFRESH_TOKEN_PEPPER environment variable is not set');
  }
  return createHmac('sha256', pepper).update(secret).digest('hex');
}

export function parseRefreshToken(
  raw: string,
): { sessionId: string; secret: string } | null {
  if (typeof raw !== 'string') return null;
  const separator = raw.indexOf('.');
  if (separator <= 0 || separator === raw.length - 1) return null;
  return {
    sessionId: raw.slice(0, separator),
    secret: raw.slice(separator + 1),
  };
}

export function safeCompareHash(a?: string | null, b?: string | null): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
