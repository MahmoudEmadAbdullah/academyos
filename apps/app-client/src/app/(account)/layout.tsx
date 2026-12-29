import { redirect } from "next/navigation";

import { PaymentReturn } from "@/components/features/billing/wallet/payment-return";
import { NotificationStream } from "@/components/features/notifications/notification-stream";
import { AppHeader } from "@/components/layout/app-header";
import { CLEAR_SESSION_ROUTE } from "@/lib/constants/auth.constant";
import { getCurrentUser } from "@/lib/server/get-current-user";
import { HydrationBoundary } from "@tanstack/react-query";
import { getLocale } from "next-intl/server";

import { ACCOUNT_SHELL } from "@/lib/queries/shell-queries";
import { prefetchShell } from "@/lib/server/prefetch-shell";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) redirect(CLEAR_SESSION_ROUTE);
  if (user.blocked) redirect(`${CLEAR_SESSION_ROUTE}?reason=ACCOUNT_BLOCKED`);

  const shell = await prefetchShell(ACCOUNT_SHELL(await getLocale()), { platform: null });

  return (
    <HydrationBoundary state={shell}>
    <div className="flex min-h-dvh flex-col bg-background">
      <AppHeader user={user} />
      <NotificationStream />
      <PaymentReturn />

      <main className="flex-1 p-4 md:p-6">{children}</main>
    </div>
    </HydrationBoundary>
  );
}
