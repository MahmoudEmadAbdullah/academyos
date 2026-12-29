import type { Metadata } from "next";

import { TranslationsView } from "../_components/translations-view";

export const metadata: Metadata = { title: "الإعدادات · الترجمة" };

export default function SettingsTranslationsPage() {
  return <TranslationsView />;
}
