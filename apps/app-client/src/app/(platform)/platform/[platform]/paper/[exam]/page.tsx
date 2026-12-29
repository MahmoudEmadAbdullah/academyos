import type { Metadata } from "next";

import { ExamView } from "../../exams/_components/exam-view";

export const metadata: Metadata = {
  title: "اختبار ورقي",
};

export default async function PaperExamPage({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  return <ExamView examId={exam} />;
}
