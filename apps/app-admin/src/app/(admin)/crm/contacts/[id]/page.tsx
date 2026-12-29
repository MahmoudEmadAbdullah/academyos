import type { Metadata } from "next";

import { ContactDetailView } from "../../_components/contact-detail-view";

export const metadata: Metadata = {
  title: "عميل",
};

export default async function CrmContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContactDetailView id={id} />;
}
