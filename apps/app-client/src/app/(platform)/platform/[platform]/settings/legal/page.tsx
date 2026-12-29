import type { Metadata } from "next";

import { LegalPagesView } from "../_components/legal-pages-view";

export const metadata: Metadata = { title: "الإعدادات · الصفحات القانونية" };

export default function SettingsLegalPage() {
  return <LegalPagesView />;
}
