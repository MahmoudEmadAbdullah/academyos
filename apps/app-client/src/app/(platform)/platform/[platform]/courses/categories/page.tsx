import { redirect } from "next/navigation";

import { platformHref } from "@/lib/utils/platform-path";

export default async function OldCategoriesPage({ params }: PageProps<"/platform/[platform]/courses/categories">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), "/courses"));
}
