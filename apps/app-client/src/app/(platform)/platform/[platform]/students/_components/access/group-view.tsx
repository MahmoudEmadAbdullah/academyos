"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconArrowRight, IconPencil, IconTrash } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@academyos/frontend-shared/components/ui/card";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useAccessActions, useStudentGroup, useStudentGroups } from "../../_hooks/use-access";
import { usePlatformStudents } from "../../_hooks/use-platform-students";
import { GrantForm } from "./grant-form";
import { GrantList } from "./grant-list";
import { GroupDialog } from "./group-dialog";
import { JoinCodes } from "./join-codes";

export function GroupView({ groupId }: { groupId: string }) {
  const t = useTranslations("access");
  const router = useRouter();
  const confirm = useConfirm();
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_STUDENTS_WRITE");

  const detail = useStudentGroup(groupId);
  const members = usePlatformStudents({ group: groupId, limit: 100 });
  const actions = useAccessActions();
  const groups = useStudentGroups();
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState("");

  const back = platformHref(subdomain, "/students/groups");

  if (detail.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!detail.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-16 text-center">
        <p className="text-sm text-muted-foreground">{detail.error?.message ?? t("loadError")}</p>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={back} />}>
          {t("back")}
        </Button>
      </div>
    );
  }

  const { group, grants, codes } = detail.data;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="icon" nativeButton={false} render={<Link href={back} />} aria-label={t("back")}>
          <IconArrowRight className="size-4 ltr:rotate-180" />
        </Button>
        <span className="size-3.5 shrink-0 rounded-full" style={{ backgroundColor: group.color ?? "#64748b" }} />
        <h1 className="min-w-0 flex-1 basis-40 truncate text-xl font-semibold tracking-tight">{group.name}</h1>

        {editable && (
          <>
            <GroupDialog
              trigger={
                <Button variant="outline" size="sm">
                  <IconPencil data-icon="inline-start" />
                  {t("edit")}
                </Button>
              }
              initial={{ name: group.name, color: group.color }}
              pending={actions.saveGroup.isPending}
              error={actions.saveGroup.error?.message}
              onSubmit={(value, done) => actions.saveGroup.mutate({ group: group._id, ...value }, { onSuccess: done })}
            />
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={async () => {
                const ok = await confirm({
                  title: t("delete"),
                  description: t("deleteGroupConfirm"),
                  confirmLabel: t("delete"),
                  destructive: true,
                });
                if (ok) actions.deleteGroup.mutate(group._id, { onSuccess: () => router.push(back) });
              }}
            >
              <IconTrash data-icon="inline-start" />
              {t("delete")}
            </Button>
          </>
        )}
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("grants")}</CardTitle>
          <CardDescription>{t("grantsHint")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <GrantList
            grants={grants}
            editable={editable}
            pending={actions.revoke.isPending}
            onRevoke={(id) => actions.revoke.mutate(id)}
          />
          {editable && (
            <GrantForm
              subject={{ group: group._id }}
              pending={actions.grant.isPending}
              error={actions.grant.error?.message}
              onGrant={(input, done) => actions.grant.mutate(input, { onSuccess: done })}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("codes")}</CardTitle>
          <CardDescription>{t("codesHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <JoinCodes
            codes={codes}
            editable={editable}
            pending={actions.createCode.isPending || actions.disableCode.isPending}
            error={actions.createCode.error?.message}
            onCreate={(input) => actions.createCode.mutate({ group: group._id, ...input })}
            onDisable={(id) => actions.disableCode.mutate(id)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("membersTitle")} · {members.data?.pagination.totalItems ?? group.stats?.members ?? 0}
          </CardTitle>
          <CardDescription>{t("membersHint")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {editable && selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2 text-sm">
              <span className="font-medium">{t("selectedCount", { count: selected.length })}</span>
              <NativeSelect aria-label={t("moveTo")} className="h-9 w-auto min-w-44" value={target} onChange={(event) => setTarget(event.target.value)}>
                <option value="">{t("moveTo")}</option>
                {(groups.data ?? [])
                  .filter((row) => row._id !== groupId)
                  .map((row) => (
                    <option key={row._id} value={row._id}>
                      {row.name}
                    </option>
                  ))}
              </NativeSelect>
              <Button
                size="sm"
                disabled={!target || actions.move.isPending}
                onClick={async () => {
                  const name = groups.data?.find((row) => row._id === target)?.name ?? "";
                  const ok = await confirm({
                    title: t("moveTitle", { count: selected.length, group: name }),
                    description: t("moveHint"),
                    confirmLabel: t("move"),
                  });
                  if (ok) {
                    actions.move.mutate(
                      { students: selected, from: groupId, to: target },
                      {
                        onSuccess: () => {
                          setSelected([]);
                          setTarget("");
                        },
                      },
                    );
                  }
                }}
              >
                {t("move")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                {t("clearSelection")}
              </Button>
              {actions.move.error && <span className="text-destructive">{actions.move.error.message}</span>}
            </div>
          )}
          {(members.data?.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noMembers")}</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {members.data!.data.map((student) => {
                const name = student.displayName ?? student.fullname;
                return (
                  <li key={student._id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    {editable && (
                      <Checkbox
                        aria-label={t("selectMember", { name })}
                        checked={selected.includes(student._id)}
                        onCheckedChange={(checked) =>
                          setSelected((rows) => (checked ? [...rows, student._id] : rows.filter((id) => id !== student._id)))
                        }
                      />
                    )}
                    <UserAvatar name={name} tone="brand" size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        <LtrText>{student.phone ?? student.email}</LtrText>
                      </p>
                    </div>
                    {editable && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        disabled={actions.setMembers.isPending}
                        onClick={async () => {
                          const ok = await confirm({
                            title: t("remove"),
                            description: t("removeMemberConfirm"),
                            confirmLabel: t("remove"),
                            destructive: true,
                          });
                          if (ok) actions.setMembers.mutate({ group: group._id, students: [student._id], member: false });
                        }}
                      >
                        {t("remove")}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
