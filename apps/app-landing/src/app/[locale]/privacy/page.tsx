import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { LegalDocument, legalMetadata } from "@/components/sections/legal-document";
import type { Locale } from "@/i18n/routing";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return legalMetadata("privacy", (await params).locale);
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  return <LegalDocument pageKey="privacy" locale={locale} />;
}
