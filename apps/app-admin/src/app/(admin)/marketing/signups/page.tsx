import type { Metadata } from "next";
import { Suspense } from "react";

import { SignupsView } from "../_components/signups-view";

export const metadata: Metadata = {
  title: "سجلّ التسجيلات",
};

export default function Page() {
  return (
    <Suspense>
      <SignupsView />
    </Suspense>
  );
}
