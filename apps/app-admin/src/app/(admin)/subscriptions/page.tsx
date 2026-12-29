import type { Metadata } from "next";

import { SubscriptionsView } from "./_components/subscriptions-view";

export const metadata: Metadata = {
  title: "الاشتراكات",
};

export default function SubscriptionsPage() {
  return <SubscriptionsView />;
}
