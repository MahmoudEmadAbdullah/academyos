import type { Metadata } from "next";

import { AdminsView } from "./_components/admins-view";

export const metadata: Metadata = {
  title: "المشرفون",
};

export default function AdminsPage() {
  return <AdminsView />;
}
