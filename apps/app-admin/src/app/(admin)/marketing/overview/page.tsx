import type { Metadata } from "next";

import { OverviewView } from "../_components/overview-view";

export const metadata: Metadata = {
  title: "الحملات الإعلانية",
};

export default function Page() {
  return <OverviewView />;
}
