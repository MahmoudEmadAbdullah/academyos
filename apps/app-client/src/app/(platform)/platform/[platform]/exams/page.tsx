import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { AssessmentsHub } from "./_components/assessments-hub";

export const metadata: Metadata = {
  title: "الاختبارات",
};

export default function ExamsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <AssessmentsHub />
    </Suspense>
  );
}
