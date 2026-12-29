import type { Metadata } from "next";

import { PlansView } from "./_components/plans-view";

export const metadata: Metadata = {
  title: "الباقات",
};

export default function PlansPage() {
  return <PlansView />;
}
