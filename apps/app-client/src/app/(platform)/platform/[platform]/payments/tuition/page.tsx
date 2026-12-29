import type { Metadata } from "next";

import { TuitionPricesView } from "../_components/tuition/prices-view";

export const metadata: Metadata = { title: "أسعار السنتر" };

export default function TuitionPricesPage() {
  return <TuitionPricesView />;
}
