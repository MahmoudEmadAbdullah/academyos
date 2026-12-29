import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalEditor } from "../_components/legal-editor";
import { LEGAL_PAGES, type LegalPageKey } from "../_lib/legal-pages";

export const metadata: Metadata = {
  title: "الصفحات القانونية",
};

export default async function LegalPageEditor({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!LEGAL_PAGES.includes(key as LegalPageKey)) notFound();
  return <LegalEditor pageKey={key as LegalPageKey} />;
}
