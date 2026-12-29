import type { Metadata } from "next";

import { DomainsView } from "./_components/domains-view";

export const metadata: Metadata = {
  title: "إدارة النطاقات",
};

export default function DomainsPage() {
  return <DomainsView />;
}
