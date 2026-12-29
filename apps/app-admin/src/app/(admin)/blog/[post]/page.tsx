import type { Metadata } from "next";
import { Suspense } from "react";

import { BlogEditor } from "../_components/editor/blog-editor";

export const metadata: Metadata = {
  title: "تعديل المقالة",
};

export default async function BlogPostPage({ params }: { params: Promise<{ post: string }> }) {
  const { post } = await params;
  return (
    <Suspense>
      <BlogEditor postId={post} />
    </Suspense>
  );
}
