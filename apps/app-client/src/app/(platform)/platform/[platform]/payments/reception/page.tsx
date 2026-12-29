import type { Metadata } from "next";

import { ReceptionView } from "../_components/tuition/reception-view";

export const metadata: Metadata = { title: "الاستقبال" };

export default function ReceptionPage() {
  return <ReceptionView />;
}
