import type { Metadata } from "next";

import { NotificationPreferencesView } from "@/components/features/notifications/notification-preferences-view";

export const metadata: Metadata = { title: "الإعدادات · الإشعارات" };

export default function SettingsNotificationsPage() {
  return <NotificationPreferencesView />;
}
