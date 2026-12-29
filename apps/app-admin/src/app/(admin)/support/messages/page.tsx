import type { Metadata } from "next";

import { MessagesView } from "../_components/messages-view";

export const metadata: Metadata = {
  title: "رسائل التواصل",
};

export default function SupportMessagesPage() {
  return <MessagesView />;
}
