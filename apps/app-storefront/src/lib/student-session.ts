import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { gql } from './api';
import { env } from './env';
import { resolveHost } from './host';
import { STUDENT_ME } from './queries';
import { DEVICE_COOKIE, studentContextHeaders } from './visitor-ip';

const ACCESS_COOKIE = 'academyos_student';
const REFRESH_COOKIE = 'academyos_student_refresh';

export interface Student {
  _id: string;
  scid: string;
  email: string | null;
  phone: string | null;
  fullname: string;
  displayName: string | null;
  avatarUrl: string | null;
  joinedAt: string;
  studentCode?: string | null;
}

interface Tokens {
  accessToken: string;
  refreshToken?: string | null;
  expiresIn: number;
}

export async function isSecureRequest(): Promise<boolean> {
  const proto = (await headers()).get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';

  return process.env.NODE_ENV === 'production';
}

export async function saveSession(tokens: Tokens): Promise<void> {
  const jar = await cookies();
  const secure = await isSecureRequest();

  jar.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  if (tokens.refreshToken) {
    jar.set(REFRESH_COOKIE, tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

async function authed<T>(query: string, variables: Record<string, unknown>, token: string) {
  const [incoming, jar] = await Promise.all([headers(), cookies()]);
  const context = studentContextHeaders(incoming, jar.get(DEVICE_COOKIE)?.value ?? null);
  return gql<T>(query, {
    variables,
    revalidate: 0,
    headers: { ...context, authorization: `Bearer ${token}` },
  });
}

export async function studentRequest<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!access) throw new Error('NO_SESSION');

  return authed<T>(query, variables, access);
}

export async function visitorRequest<T>(query: string, variables: Record<string, unknown>, forwarded: Record<string, string> = {}): Promise<T> {
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;

  return gql<T>(query, {
    variables,
    revalidate: 0,
    headers: {
      ...forwarded,
      ...(access ? { authorization: `Bearer ${access}` } : {}),
    },
  });
}

export async function studentNotificationStream(host: string, init: { lastEventId: string | null; locale: string | null; signal: AbortSignal }) {
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!access) return null;
  const url = new URL('/v1/notifications/student-stream', env.apiUrl);
  url.searchParams.set('host', host);
  return fetch(url, {
    headers: {
      authorization: `Bearer ${access}`,
      accept: 'text/event-stream',
      ...(init.lastEventId ? { 'last-event-id': init.lastEventId } : {}),
      ...(init.locale ? { 'x-locale': init.locale } : {}),
    },
    cache: 'no-store',
    signal: init.signal,
  });
}

export async function hasStudentCookie(): Promise<boolean> {
  return Boolean((await cookies()).get(ACCESS_COOKIE)?.value);
}

export const readStudent = cache(async (): Promise<Student | null> => {
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;

  if (!access) return null;

  try {
    const data = await authed<{ studentMe: { student: Student } }>(STUDENT_ME, { host: await resolveHost() }, access);
    return data.studentMe.student;
  } catch {
    return null;
  }
});
