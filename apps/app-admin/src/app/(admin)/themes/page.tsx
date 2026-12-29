import type { Metadata } from "next";

import { ThemesView } from "./_components/themes-view";

export const metadata: Metadata = {
  title: "القوالب",
};

export default function ThemesPage() {
  return <ThemesView />;
}
