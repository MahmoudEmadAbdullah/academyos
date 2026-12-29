"use client";

import type { Session } from "next-auth";
import { SessionProvider } from "next-auth/react";

import { primeTokenCache } from "@/lib/apis/graphql-client";

export function AuthProvider({ session, children }: { session: Session | null; children: React.ReactNode }) {
  primeTokenCache(session);
  return <SessionProvider session={session}>{children}</SessionProvider>;
}
