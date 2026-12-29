import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { GroupsView } from "../_components/access/groups-view";

export const metadata: Metadata = {
  title: "المجموعات",
};

export default async function StudentGroupsPage() {
  const t = await getTranslations("access");

  return (
    <div className="space-y-4">
      <header>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("groupsTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("groupsSubtitle")}</p>
        </div>
      </header>

      <GroupsView />
    </div>
  );
}
