import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { auth, signOut } from "@/auth";
import { LOGIN_ROUTE } from "@/lib/constants/auth.constant";

export async function GET(request: NextRequest) {
  const session = await auth();
  const reason = request.nextUrl.searchParams.get("reason");
  const destination = reason
    ? `${LOGIN_ROUTE}?reason=${encodeURIComponent(reason)}`
    : LOGIN_ROUTE;

  if (!session) redirect(destination);

  await signOut({ redirectTo: destination });
}
