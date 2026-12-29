import type { Metadata } from "next";

import { ConversationsView } from "../_components/conversations-view";

export const metadata: Metadata = {
  title: "محادثات أطلس",
};

export default function AtlasConversationsPage() {
  return <ConversationsView />;
}
