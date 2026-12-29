import type { Metadata } from "next";

import { AffiliateDetailView } from "../_components/affiliate-detail-view";

export const metadata: Metadata = {
  title: "مسوّق",
};

export default async function AffiliatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AffiliateDetailView id={id} />;
}
