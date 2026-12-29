import { redirect } from "next/navigation";

import { platformHref } from "@/lib/utils/platform-path";

export default async function OldCertificatesPage({ params }: PageProps<"/platform/[platform]/students/certificates">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), "/courses/certificates"));
}
