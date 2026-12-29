import type { Metadata } from "next";

import { ExamView } from "../_components/exam-view";

export const metadata: Metadata = {
  title: "الامتحان",
};

export default async function ExamPage({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  return <ExamView examId={exam} />;
}
