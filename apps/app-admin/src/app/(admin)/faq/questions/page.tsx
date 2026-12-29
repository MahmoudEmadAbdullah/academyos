import type { Metadata } from "next";

import { QuestionsView } from "../_components/questions-view";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
};

export default function FaqQuestionsPage() {
  return <QuestionsView />;
}
