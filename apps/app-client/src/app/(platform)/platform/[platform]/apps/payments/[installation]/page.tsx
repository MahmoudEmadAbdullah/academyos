import type { Metadata } from "next";

import { PaymentAppView } from "../../_components/payment-app-view";

export const metadata: Metadata = { title: "التطبيقات · طريقة دفع" };

export default async function PaymentAppPage({ params }: { params: Promise<{ installation: string }> }) {
  const { installation } = await params;
  return <PaymentAppView installationId={installation} />;
}
