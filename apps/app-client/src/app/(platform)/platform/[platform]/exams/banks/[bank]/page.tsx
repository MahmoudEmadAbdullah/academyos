import type { Metadata } from "next";

import { BankView } from "../../_components/bank-view";

export const metadata: Metadata = {
  title: "بنك الأسئلة",
};

export default async function QuestionBankPage({ params }: { params: Promise<{ bank: string }> }) {
  const { bank } = await params;
  return <BankView bankId={bank} />;
}
