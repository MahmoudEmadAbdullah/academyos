import type { Metadata } from "next";

import { IdentityView } from "../_components/identity-view";
import { CenterFeaturesCard } from "../_components/center-features-card";

export const metadata: Metadata = { title: "الإعدادات · تفاصيل المنصّة" };

export default function SettingsGeneralPage() {
  return (
    <div className="space-y-5">
      <IdentityView />
      <CenterFeaturesCard />
    </div>
  );
}
