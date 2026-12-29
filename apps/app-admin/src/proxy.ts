import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { auth } from "@/auth";

type ProxyHandler = (request: NextRequest, event: NextFetchEvent) => Promise<Response>;

const withAuth = auth(() => NextResponse.next()) as unknown as Promise<ProxyHandler>;

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const handler = await withAuth;
  return handler(request, event);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
