import type { Metadata } from "next";

import { PlatformsView } from "./_components/platforms-view";

export const metadata: Metadata = {
  title: "المنصّات",
};

export default function PlatformsPage() {
  return <PlatformsView />;
}
