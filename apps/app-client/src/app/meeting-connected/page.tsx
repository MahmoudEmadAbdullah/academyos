import type { Metadata } from "next";

import { MeetingConnectedNotice } from "./meeting-connected-notice";

export const metadata: Metadata = {
  title: "ربط الحساب",
  robots: { index: false, follow: false },
};

export default function MeetingConnectedPage() {
  return <MeetingConnectedNotice />;
}
