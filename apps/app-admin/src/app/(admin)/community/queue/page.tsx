import type { Metadata } from "next";

import { QueueView } from "../_components/queue-view";

export const metadata: Metadata = { title: "طابور المراجعة" };

export default function CommunityQueueViewPage() {
  return <QueueView />;
}
