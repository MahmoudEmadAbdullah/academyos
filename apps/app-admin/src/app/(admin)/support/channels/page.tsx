import type { Metadata } from "next";

import { ChannelsView } from "../_components/channels-view";

export const metadata: Metadata = {
  title: "وسائل التواصل",
};

export default function SupportChannelsPage() {
  return <ChannelsView />;
}
