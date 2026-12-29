import type { Metadata } from "next";

import { DangerSection } from "../_components/danger-section";

export const metadata: Metadata = { title: "الإعدادات · منطقة الخطر" };

export default function SettingsDangerPage() {
  return <DangerSection />;
}
