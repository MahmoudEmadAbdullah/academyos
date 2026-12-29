import type { Metadata } from "next";

import { AtlasOverviewView } from "../_components/atlas-overview-view";

export const metadata: Metadata = {
  title: "أطلس — نظرة عامّة",
};

export default function AtlasPage() {
  return <AtlasOverviewView />;
}
