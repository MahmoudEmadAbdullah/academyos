import type { Metadata } from "next";

import { BankFolderView } from "../../../_components/bank-folder-view";

export const metadata: Metadata = {
  title: "بنوك الأسئلة",
};

export default async function BankFolderPage({ params }: { params: Promise<{ folder: string }> }) {
  const { folder } = await params;
  return <BankFolderView folderId={folder} />;
}
