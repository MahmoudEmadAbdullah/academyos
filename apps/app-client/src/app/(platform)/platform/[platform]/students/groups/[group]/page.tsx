import type { Metadata } from "next";

import { GroupView } from "../../_components/access/group-view";

export const metadata: Metadata = {
  title: "المجموعة",
};

export default async function StudentGroupPage({ params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  return <GroupView groupId={group} />;
}
