import type { Metadata } from "next";

import { ContentView } from "../_components/content-view";

export const metadata: Metadata = { title: "محتوى المجتمع" };

export default function CommunityContentViewPage() {
  return <ContentView />;
}
