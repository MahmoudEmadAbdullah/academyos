"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconPlus, IconUsersGroup } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent } from "@academyos/frontend-shared/components/ui/card";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useAccessActions, useStudentGroups } from "../../_hooks/use-access";
import { GroupDialog } from "./group-dialog";

export function GroupsView() {
  const t = useTranslations("access");
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_STUDENTS_WRITE");
  const groups = useStudentGroups();
  const { saveGroup } = useAccessActions();

  const create = editable ? (
    <GroupDialog
      trigger={
        <Button>
          <IconPlus data-icon="inline-start" />
          {t("newGroup")}
        </Button>
      }
      pending={saveGroup.isPending}
      error={saveGroup.error?.message}
      onSubmit={(value, done) => saveGroup.mutate(value, { onSuccess: done })}
    />
  ) : null;

  if (groups.isPending) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
    );
  }

  if (groups.error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => groups.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const rows = groups.data ?? [];

  if (!rows.length) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <IconUsersGroup className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("groupsEmptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("groupsEmptyHint")}</p>
          </div>
          {create}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">{create ?? <p className="text-xs text-muted-foreground">{t("readOnly")}</p>}</div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((group) => (
          <Link
            key={group._id}
            href={platformHref(subdomain, `/students/groups/${group._id}`)}
            className="group flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div className="flex items-center gap-2.5">
              <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: group.color ?? "#64748b" }} />
              <p className="truncate font-medium group-hover:text-primary">{group.name}</p>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{t("members", { count: group.stats?.members ?? 0 })}</span>
              <span>{t("grantsCount", { count: group.stats?.grants ?? 0 })}</span>
              <span>{t("codesCount", { count: group.stats?.activeCodes ?? 0 })}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
