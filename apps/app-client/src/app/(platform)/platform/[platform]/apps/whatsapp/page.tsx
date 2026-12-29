import type { Metadata } from "next";

import { WhatsappView } from "../_components/whatsapp-view";

export const metadata: Metadata = {
  title: "واتساب",
};

export default function WhatsappPage() {
  return <WhatsappView />;
}
