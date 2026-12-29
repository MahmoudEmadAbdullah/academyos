import type { Metadata } from "next";

import { UsersView } from "../_components/users-view";

export const metadata: Metadata = {
  title: "قائمة المستخدمين",
};

export default function UsersPage() {
  return <UsersView />;
}
