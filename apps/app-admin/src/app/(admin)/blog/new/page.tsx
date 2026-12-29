import type { Metadata } from "next";
import { Suspense } from "react";

import { BlogEditor } from "../_components/editor/blog-editor";

export const metadata: Metadata = {
  title: "مقالة جديدة",
};

export default function NewBlogPostPage() {
  return (
    <Suspense>
      <BlogEditor postId={null} />
    </Suspense>
  );
}
