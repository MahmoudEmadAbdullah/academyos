import type { Metadata } from "next";

import { LinksView } from "../_components/links-view";

export const metadata: Metadata = {
  title: "روابط الحملات",
};

export default function Page() {
  return <LinksView />;
}
