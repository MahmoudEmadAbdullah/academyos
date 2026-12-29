import type { Metadata } from "next";

import { LanguagesSection } from "../_components/languages-section";

export const metadata: Metadata = { title: "الإعدادات · اللغات" };

export default function SettingsLanguagesPage() {
  return <LanguagesSection />;
}
