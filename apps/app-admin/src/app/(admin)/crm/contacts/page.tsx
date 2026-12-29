import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { ContactsView } from "../_components/contacts-view";

export const metadata: Metadata = {
  title: "العملاء",
};

export default async function Page() {
  const t = await getTranslations("crm");

  return (
    <div className="space-y-6">
      <PageHeader title={t("contacts.title")} subtitle={t("contacts.subtitle")} />
      <ContactsView />
    </div>
  );
}
