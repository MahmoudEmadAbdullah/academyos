import type { Metadata } from "next";

import { PostComposer } from "../../_components/post-composer";

export const metadata: Metadata = { title: "تعديل منشور" };

export default async function EditCommunityPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PostComposer id={id} />;
}
