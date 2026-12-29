import type { Metadata } from "next";

import { MediaLibraryView } from "./_components/media-library-view";

export const metadata: Metadata = {
  title: "مكتبة الوسائط",
};

export default function MediaLibraryPage() {
  return <MediaLibraryView />;
}
