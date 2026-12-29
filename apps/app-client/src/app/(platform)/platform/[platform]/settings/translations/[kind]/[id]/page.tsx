import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TranslationEditor } from "../../../_components/translation-editor";
import { TRANSLATION_KINDS, type TranslationKind } from "../../../_hooks/translation-kinds";

export const metadata: Metadata = { title: "الإعدادات · الترجمة" };

export default async function SettingsTranslationItemPage({
  params,
}: PageProps<"/platform/[platform]/settings/translations/[kind]/[id]">) {
  const { kind, id } = await params;
  const upper = kind.toUpperCase() as TranslationKind;
  if (!TRANSLATION_KINDS.includes(upper)) notFound();
  return <TranslationEditor kind={upper} id={decodeURIComponent(id)} />;
}
