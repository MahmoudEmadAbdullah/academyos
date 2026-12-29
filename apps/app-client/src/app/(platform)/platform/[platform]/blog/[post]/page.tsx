import type { Metadata } from "next";

import { BlogEditor } from "../_components/editor/blog-editor";

export const metadata: Metadata = {
  title: "تعديل المقالة",
};

export default async function BlogPostPage({ params }: { params: Promise<{ post: string }> }) {
  const { post } = await params;
  return <BlogEditor postId={post} />;
}
