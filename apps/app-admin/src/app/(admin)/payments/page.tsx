import type { Metadata } from "next";

import { PaymentsView } from "./_components/payments-view";

export const metadata: Metadata = {
  title: "المعاملات",
};

export default function PaymentsPage() {
  return <PaymentsView />;
}
