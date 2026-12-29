import type { Metadata } from "next";

import { PlatformView } from "../_components/platform-view";

export const metadata: Metadata = {
  title: "تفاصيل المنصّة",
};

export default async function PlatformPage({ params }: PageProps<"/platforms/[platform]">) {
  const { platform } = await params;
  return <PlatformView id={platform} />;
}
