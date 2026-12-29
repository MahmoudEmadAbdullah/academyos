import { Suspense } from "react";
import type { Metadata } from "next";

import { PostView } from "../_components/post-view";

export const metadata: Metadata = { title: "مجتمع أكاديمي أو إس" };

export default async function CommunityPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <PostView id={id} />
    </Suspense>
  );
}
