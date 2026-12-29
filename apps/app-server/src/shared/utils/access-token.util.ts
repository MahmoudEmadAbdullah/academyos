import { randomUUID } from 'crypto';
import * as jwt from 'jsonwebtoken';
import { JwtPayload } from 'jsonwebtoken';
import { AUTH_TOKEN_AUDIENCE, AUTH_TOKEN_ISSUER } from 'src/shared/constants';
import { SessionSubject, TokenPurpose, UserRole } from '@academyos/enums';

export interface AccessTokenPayload extends JwtPayload {
  _id: string;
  typ: TokenPurpose.ACCESS;
  type: SessionSubject;
  sid: string;
  role: UserRole;
  phone?: string;
  email?: string;
  pa?: string;
}

export type VerifyAccessTokenResult =
  | { status: 'ok'; payload: AccessTokenPayload }
  | { status: 'expired' }
  | { status: 'invalid' };

const accessSecret = (): string => {
  const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET / JWT_SECRET environment variable is not set');
  }
  return secret;
};

export interface SignAccessTokenInput {
  _id: string;
  type: SessionSubject;
  sid: string;
  role: UserRole;
  ttlSec: number;
  phone?: string | null;
  email?: string | null;
  pa?: string | null;
}

export function signAccessToken({ ttlSec, ...claims }: SignAccessTokenInput): string {
  const payload: Record<string, unknown> = {
    ...claims,
    typ: TokenPurpose.ACCESS,
    jti: randomUUID(),
  };

  for (const key of Object.keys(payload)) {
    if (payload[key] === undefined || payload[key] === null) delete payload[key];
  }

  return jwt.sign(payload, accessSecret(), {
    expiresIn: ttlSec,
    issuer: AUTH_TOKEN_ISSUER,
    audience: AUTH_TOKEN_AUDIENCE,
  });
}

export function verifyAccessToken(token: string): VerifyAccessTokenResult {
  try {
    const decoded = jwt.verify(token, accessSecret(), {
      clockTolerance: 5,
      issuer: AUTH_TOKEN_ISSUER,
      audience: AUTH_TOKEN_AUDIENCE,
    });

    if (!decoded || typeof decoded === 'string') return { status: 'invalid' };

    const payload = decoded as AccessTokenPayload;
    if (payload.typ !== TokenPurpose.ACCESS) return { status: 'invalid' };

    return { status: 'ok', payload };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) return { status: 'expired' };
    return { status: 'invalid' };
  }
}
