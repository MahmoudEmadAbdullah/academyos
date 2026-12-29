import { cookies } from "next/headers";
import { HydrationBoundary } from "@tanstack/react-query";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { NotificationStream } from "@/components/features/notifications/notification-stream";
import { AppHeader } from "@/components/layout/app-header";
import { AssistantPanel } from "@/components/features/assistant/assistant-panel";
import { AssistantProvider } from "@/components/features/assistant/assistant.provider";
import { BillingGate } from "@/components/features/billing/billing-gate";
import { PaymentReturn } from "@/components/features/billing/wallet/payment-return";
import { SupportSessionBar } from "@/components/features/support/support-session-bar";
import { PlatformProvider } from "@/components/providers/components/platform.provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { CLEAR_SESSION_ROUTE } from "@/lib/constants/auth.constant";
import { getCurrentUser } from "@/lib/server/get-current-user";
import { requirePlatform } from "@/lib/server/get-platform";
import { prefetchShell } from "@/lib/server/prefetch-shell";
import { PLATFORM_SHELL } from "@/lib/queries/shell-queries";

export default async function PlatformShellLayout({
  children,
  params,
}: LayoutProps<"/platform/[platform]">) {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);

  if (!user) redirect(CLEAR_SESSION_ROUTE);
  if (user.blocked) redirect(`${CLEAR_SESSION_ROUTE}?reason=ACCOUNT_BLOCKED`);

  const active = await requirePlatform(params);
  const shell = await prefetchShell(PLATFORM_SHELL(active.platform.subdomain, await getLocale()), {
    platform: active.platform.subdomain,
    access: active.access,
  });

  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <HydrationBoundary state={shell}>
    <PlatformProvider platform={active.platform} access={active.access}>
      <SidebarProvider
        defaultOpen={sidebarOpen}
        className="h-svh min-h-0 flex-col overflow-hidden"
      >
        <AssistantProvider>
        <SupportSessionBar />
        <AppHeader user={user} inPlatform />
        <NotificationStream platform={{ _id: String(active.platform._id), subdomain: active.platform.subdomain }} />
        <PaymentReturn />

        <div className="flex min-h-0 flex-1">
          <AppSidebar />

          <SidebarInset className="min-w-0 overflow-y-auto overflow-x-hidden">
            <div className="p-4 md:p-6">
              <BillingGate>{children}</BillingGate>
            </div>
          </SidebarInset>

          <AssistantPanel />
        </div>
        </AssistantProvider>
      </SidebarProvider>
    </PlatformProvider>
    </HydrationBoundary>
  );
}
