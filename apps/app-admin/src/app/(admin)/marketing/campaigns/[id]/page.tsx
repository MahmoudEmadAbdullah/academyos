import type { Metadata } from "next";

import { CampaignDetailView } from "../../_components/campaign-detail-view";

export const metadata: Metadata = {
  title: "حملة",
};

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignDetailView id={id} />;
}
