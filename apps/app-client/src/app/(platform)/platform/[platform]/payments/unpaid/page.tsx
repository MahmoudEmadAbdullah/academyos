import type { Metadata } from "next";

import { UnpaidView } from "../_components/tuition/unpaid-view";

export const metadata: Metadata = { title: "الرسوم المستحقّة" };

export default function UnpaidPage() {
  return <UnpaidView />;
}
