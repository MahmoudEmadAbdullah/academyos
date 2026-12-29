import type { Metadata } from "next";

import { SubscriptionsView } from "../../payments/_components/subscriptions/subscriptions-view";

export const metadata: Metadata = { title: "الاشتراكات" };

export default function StudentSubscriptionsPage() {
  return <SubscriptionsView />;
}
