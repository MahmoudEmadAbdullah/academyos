import { redirect } from "next/navigation";

import { PlatformProvider } from "@/components/providers/components/platform.provider";
import { CLEAR_SESSION_ROUTE } from "@/lib/constants/auth.constant";
import { getCurrentUser } from "@/lib/server/get-current-user";
import { requirePlatform } from "@/lib/server/get-platform";

export default async function BuilderLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ platform: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) redirect(CLEAR_SESSION_ROUTE);
  if (user.blocked) redirect(`${CLEAR_SESSION_ROUTE}?reason=ACCOUNT_BLOCKED`);

  const active = await requirePlatform(params);

  return (
    <PlatformProvider platform={active.platform} access={active.access}>
      <div className="flex h-dvh flex-col overflow-hidden bg-canvas">{children}</div>
    </PlatformProvider>
  );
}
