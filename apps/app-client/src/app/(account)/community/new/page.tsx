import { Suspense } from "react";
import type { Metadata } from "next";

import { PostComposer } from "../_components/post-composer";

export const metadata: Metadata = { title: "سؤال جديد" };

export default function NewCommunityPostPage() {
  return (
    <Suspense>
      <PostComposer />
    </Suspense>
  );
}
