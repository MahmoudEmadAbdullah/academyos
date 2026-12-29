import type { Metadata } from "next";

import { RoomsView } from "../../_components/schedule/rooms-view";

export const metadata: Metadata = { title: "القاعات" };

export default function ScheduleRoomsPage() {
  return <RoomsView />;
}
