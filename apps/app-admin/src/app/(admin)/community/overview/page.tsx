import type { Metadata } from "next";

import { OverviewView } from "../_components/overview-view";

export const metadata: Metadata = { title: "مجتمع أكاديمي أو إس — نظرة عامّة" };

export default function CommunityOverviewViewPage() {
  return <OverviewView />;
}
