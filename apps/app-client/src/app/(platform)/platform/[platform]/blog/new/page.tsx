import type { Metadata } from "next";

import { BlogEditor } from "../_components/editor/blog-editor";

export const metadata: Metadata = {
  title: "مقالة جديدة",
};

export default function NewBlogPostPage() {
  return <BlogEditor postId={null} />;
}
