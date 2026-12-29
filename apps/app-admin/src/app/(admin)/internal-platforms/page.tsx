import type { Metadata } from "next";

import { PlatformsView } from "../platforms/_components/platforms-view";

export const metadata: Metadata = {
  title: "المنصّات الداخلية",
};

export default function InternalPlatformsPage() {
  return <PlatformsView internalOnly />;
}
