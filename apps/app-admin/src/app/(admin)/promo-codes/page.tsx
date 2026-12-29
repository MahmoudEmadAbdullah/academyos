import type { Metadata } from "next";

import { PromoCodesView } from "./_components/promo-codes-view";

export const metadata: Metadata = {
  title: "أكواد الخصم",
};

export default function PromoCodesPage() {
  return <PromoCodesView />;
}
