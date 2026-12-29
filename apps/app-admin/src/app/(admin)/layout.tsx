import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AdminProvider } from "@/components/providers/components/admin.provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { CLEAR_SESSION_ROUTE } from "@/lib/constants/auth.constant";
import { getCurrentAdmin } from "@/lib/server/get-current-admin";

export default async function AdminShellLayout({ children }: { children: React.ReactNode }) {
  const [admin, cookieStore] = await Promise.all([getCurrentAdmin(), cookies()]);

  if (!admin) redirect(CLEAR_SESSION_ROUTE);

  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <AdminProvider user={admin.user} access={admin.admin}>
      <SidebarProvider defaultOpen={sidebarOpen} className="h-svh min-h-0 flex-col overflow-hidden">
        <AppHeader />

        <div className="flex min-h-0 flex-1">
          <AppSidebar />

          <SidebarInset className="min-w-0 overflow-x-hidden overflow-y-auto">
            <div className="p-4 md:p-6">{children}</div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </AdminProvider>
  );
}
