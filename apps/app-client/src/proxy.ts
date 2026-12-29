import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { auth } from "@/auth";
import { PLATFORM_HEADER } from "@/lib/constants/api.constant";
import { captureAttribution } from "@/lib/utils/attribution";
import { platformFromPath } from "@/lib/utils/platform-path";

type ProxyHandler = (
  request: NextRequest,
  event: NextFetchEvent,
) => Promise<Response>;

const withAuth = auth((request) => {
  const { pathname } = request.nextUrl;
  const headers = new Headers(request.headers);

  const platform = platformFromPath(pathname);
  if (platform) headers.set(PLATFORM_HEADER, platform);
  else headers.delete(PLATFORM_HEADER);

  return captureAttribution(request, NextResponse.next({ request: { headers } }));
}) as unknown as Promise<ProxyHandler>;

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const handler = await withAuth;
  return handler(request, event);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
