import { Suspense } from "react";
import type { Metadata } from "next";

import { CommunityHomeView } from "./_components/community-home-view";

export const metadata: Metadata = { title: "مجتمع أكاديمي أو إس" };

export default function CommunityPage() {
  return (
    <Suspense>
      <CommunityHomeView />
    </Suspense>
  );
}
