import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import { captureAttribution } from "./lib/attribution";
import { captureReferral } from "./lib/referral";

const intl = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  return captureAttribution(request, captureReferral(request, intl(request)));
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
