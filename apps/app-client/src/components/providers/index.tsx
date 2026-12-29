import { getLocale, getMessages } from "next-intl/server";

import { auth } from "@/auth";

import { TooltipProvider } from "@academyos/frontend-shared/components/ui/tooltip";

import { AuthProvider } from "./components/auth.provider";
import { ConfirmProvider } from "./components/confirm.provider";
import { DirectionProvider } from "@academyos/frontend-shared/components/providers/components/direction.provider";
import { IntlProvider } from "@academyos/frontend-shared/components/providers/components/intl.provider";
import { QueryProvider } from "./components/query.provider";
import { SessionWatcher } from "./components/session-watcher";

export async function Providers({ children }: { children: React.ReactNode }) {
  const [locale, messages, session] = await Promise.all([getLocale(), getMessages(), auth()]);
  const direction = locale === "ar" ? "rtl" : "ltr";

  return (
    <AuthProvider session={session}>
      <IntlProvider locale={locale} messages={messages}>
        <QueryProvider>
          <DirectionProvider direction={direction}>
            <TooltipProvider delay={300}>
              <SessionWatcher />
              <ConfirmProvider>{children}</ConfirmProvider>
            </TooltipProvider>
          </DirectionProvider>
        </QueryProvider>
      </IntlProvider>
    </AuthProvider>
  );
}
