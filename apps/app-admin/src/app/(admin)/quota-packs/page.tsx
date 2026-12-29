import type { Metadata } from "next";

import { QuotaPacksView } from "./_components/quota-packs-view";

export const metadata: Metadata = {
  title: "الحِزم الإضافية",
};

export default function QuotaPacksPage() {
  return <QuotaPacksView />;
}
