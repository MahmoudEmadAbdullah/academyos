import type { Metadata } from "next";

import { QuestionEditor } from "../../_components/question-editor";

export const metadata: Metadata = {
  title: "تعديل السؤال",
};

export default async function EditFaqQuestionPage({ params }: { params: Promise<{ question: string }> }) {
  const { question } = await params;
  return <QuestionEditor itemKey={decodeURIComponent(question)} />;
}
