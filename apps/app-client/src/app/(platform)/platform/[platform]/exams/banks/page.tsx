import type { Metadata } from "next";

import { BankFoldersView } from "../_components/bank-folders-view";

export const metadata: Metadata = {
  title: "بنوك الأسئلة",
};

export default function QuestionBanksPage() {
  return <BankFoldersView />;
}
