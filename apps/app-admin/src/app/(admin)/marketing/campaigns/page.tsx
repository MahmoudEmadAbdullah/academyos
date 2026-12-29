import type { Metadata } from "next";

import { CampaignsView } from "../_components/campaigns-view";

export const metadata: Metadata = {
  title: "الحملات",
};

export default function Page() {
  return <CampaignsView />;
}
