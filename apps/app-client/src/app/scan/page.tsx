import type { Metadata } from "next";

import { BrandLockup } from "@academyos/frontend-shared/components/custom/logo";

import { ScanScreen } from "./scan-screen";

export const metadata: Metadata = {
  title: "تصوير أوراق الاختبار",
  robots: { index: false, follow: false },
};

export default function ScanPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-background px-4 py-8">
      <BrandLockup className="mb-6 text-lg" />
      <ScanScreen />
    </div>
  );
}
