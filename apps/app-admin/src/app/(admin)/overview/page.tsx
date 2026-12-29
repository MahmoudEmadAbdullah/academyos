import type { Metadata } from "next";

import { OverviewView } from "./_components/overview-view";

export const metadata: Metadata = {
  title: "نظرة عامّة",
};

export default function OverviewPage() {
  return <OverviewView />;
}
