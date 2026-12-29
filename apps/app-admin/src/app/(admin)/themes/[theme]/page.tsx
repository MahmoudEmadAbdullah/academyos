import type { Metadata } from "next";

import { ThemeView } from "../_components/theme-view";

export const metadata: Metadata = {
  title: "تفاصيل القالب",
};

export default async function ThemePage({ params }: PageProps<"/themes/[theme]">) {
  const { theme } = await params;
  return <ThemeView id={theme} />;
}
