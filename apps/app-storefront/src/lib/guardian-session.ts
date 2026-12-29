import 'server-only';
import { cookies } from 'next/headers';
import { ApiError, gql } from './api';
import { isSecureRequest } from './student-session';

const ACCESS_COOKIE = 'academyos_guardian';
const REFRESH_COOKIE = 'academyos_guardian_refresh';
const MONTH = 60 * 60 * 24 * 30;

export class GuardianSessionExpired extends Error {}

export async function hasGuardianSession(): Promise<boolean> {
  return Boolean((await cookies()).get(ACCESS_COOKIE)?.value);
}

export async function saveGuardianSession(tokens: { accessToken: string; refreshToken?: string | null }): Promise<void> {
  const jar = await cookies();
  const secure = await isSecureRequest();
  jar.set(ACCESS_COOKIE, tokens.accessToken, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MONTH });
  if (tokens.refreshToken) jar.set(REFRESH_COOKIE, tokens.refreshToken, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MONTH });
}

export async function clearGuardianSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

export async function guardianRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null;
}

export async function guardianRequest<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!access) throw new GuardianSessionExpired('NO_SESSION');
  try {
    return await gql<T>(query, { variables, revalidate: 0, headers: { authorization: `Bearer ${access}` } });
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 401)) {
      throw new GuardianSessionExpired(error.code);
    }
    throw error;
  }
}
