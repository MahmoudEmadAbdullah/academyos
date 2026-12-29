import type { Metadata } from "next";

import { MembersView } from "../_components/members-view";

export const metadata: Metadata = { title: "أعضاء المجتمع" };

export default function CommunityMembersViewPage() {
  return <MembersView />;
}
