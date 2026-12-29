import { Suspense } from "react";
import type { Metadata } from "next";

import { MineView } from "../_components/mine-view";

export const metadata: Metadata = { title: "مشاركاتي في المجتمع" };

export default function MyCommunityPage() {
  return (
    <Suspense>
      <MineView />
    </Suspense>
  );
}
