import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MeetingAppView } from "../../_components/meeting-app-view";
import { meetingProviderOfSlug } from "../../_lib/meeting-slugs";

export const metadata: Metadata = { title: "التطبيقات · الحصص المباشرة" };

export default async function MeetingAppPage({ params }: { params: Promise<{ provider: string }> }) {
  const { provider: slug } = await params;
  const provider = meetingProviderOfSlug(slug);
  if (!provider) notFound();
  return <MeetingAppView provider={provider} />;
}
