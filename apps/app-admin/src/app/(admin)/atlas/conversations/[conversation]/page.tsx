import type { Metadata } from "next";

import { ConversationView } from "../../_components/conversation-view";

export const metadata: Metadata = {
  title: "محادثة أطلس",
};

export default async function AtlasConversationPage({ params }: { params: Promise<{ conversation: string }> }) {
  const { conversation } = await params;
  return <ConversationView id={conversation} />;
}
