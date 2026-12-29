import type { Metadata } from "next";

import { RolesView } from "./_components/roles-view";

export const metadata: Metadata = {
  title: "الأدوار والصلاحيات",
};

export default function RolesPage() {
  return <RolesView />;
}
