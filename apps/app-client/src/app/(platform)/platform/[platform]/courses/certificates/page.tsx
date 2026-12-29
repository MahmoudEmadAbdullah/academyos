import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CertificatesView } from "../../students/_components/certificates-view";

export const metadata: Metadata = {
  title: "شهادات الإتمام",
};

export default async function CourseCertificatesPage() {
  const t = await getTranslations("certificates");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <CertificatesView />
    </div>
  );
}
