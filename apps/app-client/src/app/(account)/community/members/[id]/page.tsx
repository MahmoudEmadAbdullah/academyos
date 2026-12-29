import { Suspense } from "react";
import type { Metadata } from "next";

import { ProfileView } from "../../_components/profile-view";

export const metadata: Metadata = { title: "ملف عضو — مجتمع أكاديمي أو إس" };

export default async function CommunityMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <ProfileView id={id} />
    </Suspense>
  );
}
