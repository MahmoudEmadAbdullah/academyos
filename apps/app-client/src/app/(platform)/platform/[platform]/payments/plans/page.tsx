import type { Metadata } from "next";

import { SubscriptionPlansView } from "../_components/subscriptions/plans-view";

export const metadata: Metadata = { title: "خطط الاشتراك" };

export default function SubscriptionPlansPage() {
  return <SubscriptionPlansView />;
}
