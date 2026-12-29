import { auth } from "@/auth";

import { SupportSessionNotice } from "./support-session-notice";

export async function SupportSessionBar() {
  const session = await auth();
  if (!session?.impersonating) return null;
  return <SupportSessionNotice expiresAt={session.sessionAbsoluteExpiresAt ?? null} />;
}
