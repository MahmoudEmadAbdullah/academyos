import type { Metadata } from "next";

import { QuestionEditor } from "../../_components/question-editor";

export const metadata: Metadata = {
  title: "إضافة سؤال",
};

export default function NewFaqQuestionPage() {
  return <QuestionEditor itemKey={null} />;
}
