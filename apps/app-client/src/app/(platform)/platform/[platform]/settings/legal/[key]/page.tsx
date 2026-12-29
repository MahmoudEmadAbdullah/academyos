import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalEditor } from "../../_components/legal-editor";
import { isLegalKey } from "../../_hooks/legal-pages";

export const metadata: Metadata = { title: "الإعدادات · الصفحات القانونية" };

export default async function SettingsLegalEditorPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isLegalKey(key)) notFound();
  return <LegalEditor pageKey={key} />;
}
