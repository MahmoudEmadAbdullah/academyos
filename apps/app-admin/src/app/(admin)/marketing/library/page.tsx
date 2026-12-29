import type { Metadata } from "next";

import { LibraryView } from "../_components/library-view";

export const metadata: Metadata = {
  title: "المحتوى والجماهير",
};

export default function Page() {
  return <LibraryView />;
}
