import type { Metadata } from "next";

import { CourseEditor } from "./_components/course-editor";

export const metadata: Metadata = {
  title: "تعديل الكورس",
};

export default async function CourseEditorPage({ params }: { params: Promise<{ course: string }> }) {
  const { course } = await params;
  return <CourseEditor courseId={course} />;
}
