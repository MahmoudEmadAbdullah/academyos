import type { Metadata } from "next";

import { DomainsView } from "../_components/domains-view";

export const metadata: Metadata = { title: "الإعدادات · النطاقات والروابط" };

export default function SettingsDomainsPage() {
  return <DomainsView />;
}
