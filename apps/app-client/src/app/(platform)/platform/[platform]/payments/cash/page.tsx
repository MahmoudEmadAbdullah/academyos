import type { Metadata } from "next";

import { CashView } from "../_components/tuition/cash-view";

export const metadata: Metadata = { title: "الخزنة" };

export default function CashPage() {
  return <CashView />;
}
