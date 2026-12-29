import type { Metadata } from "next";

import { SupportHandoff } from "@/components/features/support/support-handoff";

export const metadata: Metadata = {
  title: "جلسة دعم",
  robots: { index: false, follow: false },
};

export default function ImpersonatePage() {
  return <SupportHandoff />;
}
