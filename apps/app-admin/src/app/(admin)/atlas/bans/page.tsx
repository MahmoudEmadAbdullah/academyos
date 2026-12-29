import type { Metadata } from "next";

import { BansView } from "../_components/bans-view";

export const metadata: Metadata = {
  title: "حظر أطلس",
};

export default function AtlasBansPage() {
  return <BansView />;
}
