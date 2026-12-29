import { NextResponse, type NextRequest } from 'next/server';
import { gql } from '@/lib/api';
import { REFRESH_GUARDIAN_SESSION } from '@/lib/guardian';
import { clearGuardianSession, guardianRefreshToken, saveGuardianSession } from '@/lib/guardian-session';
import { GUARDIAN_SLUG } from '@/lib/guardian-types';

export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get('next');
  const target = next && next.startsWith(GUARDIAN_SLUG) ? next : GUARDIAN_SLUG;
  const refreshToken = await guardianRefreshToken();
  try {
    if (!refreshToken) throw new Error('NO_REFRESH');
    const data = await gql<{ refreshGuardianSession: { tokens: { accessToken: string; refreshToken: string | null } } }>(REFRESH_GUARDIAN_SESSION, {
      variables: { refreshToken },
      revalidate: 0,
    });
    await saveGuardianSession(data.refreshGuardianSession.tokens);
    return NextResponse.redirect(new URL(target, request.url));
  } catch {
    await clearGuardianSession();
    return NextResponse.redirect(new URL(GUARDIAN_SLUG, request.url));
  }
}
