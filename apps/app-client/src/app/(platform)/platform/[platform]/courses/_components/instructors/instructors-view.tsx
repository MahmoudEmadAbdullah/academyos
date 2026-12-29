"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconClock, IconEyeOff, IconKey, IconPencil, IconPlus, IconTrash, IconUserCheck, IconUsers } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { type Instructor, useInstructorActions, useInstructors } from "../../_hooks/use-instructors";
import { InstructorDialog } from "./instructor-dialog";
import { InstructorFace } from "./instructor-face";
import { TeacherAccountDialog } from "./teacher-account-dialog";
import { useTeamInvitations } from "../../../settings/_hooks/use-team";

export function InstructorsView() {
  const t = useTranslations("instructors");
  const { can } = usePlatform();
  const editable = can("PLATFORM_COURSES_WRITE");
  const confirm = useConfirm();
  const instructors = useInstructors();
  const { save, remove, reorder } = useInstructorActions();
  const [editing, setEditing] = useState<Instructor | "new" | null>(null);
  const manageTeam = can("PLATFORM_MEMBERS_WRITE");
  const invitations = useTeamInvitations(manageTeam);
  const [account, setAccount] = useState<Instructor | null>(null);
  const pendingCode = (instructor: Instructor) =>
    (invitations.data ?? []).find((row) => row.kind === "CODE" && row.instructor === instructor._id && row.status !== "ACCEPTED" && row.status !== "REVOKED") ?? null;

  if (instructors.isPending) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-20 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (instructors.error || !instructors.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => instructors.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const rows = instructors.data;

  const move = (index: number, step: number) => {
    const ids = rows.map((row) => row._id);
    const [item] = ids.splice(index, 1);
    ids.splice(index + step, 0, item);
    reorder.mutate(ids);
  };

  const destroy = async (instructor: Instructor) => {
    const ok = await confirm({
      title: t("deleteTitle", { name: instructor.name }),
      description: t("deleteHint", { count: instructor.courses }),
      confirmLabel: t("delete"),
      destructive: true,
    });
    remove.reset();
    if (ok) remove.mutate(instructor._id);
  };

  const create = editable ? (
    <Button onClick={() => setEditing("new")}>
      <IconPlus data-icon="inline-start" />
      {t("new")}
    </Button>
  ) : null;

  return (
    <div className="space-y-4">
      {remove.error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {remove.error.message}
        </p>
      )}
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <IconUsers className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
          {create}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="basis-72 text-xs text-muted-foreground">{t("orderHint")}</p>
            {create}
          </div>

          <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
            {rows.map((instructor, index) => (
              <li key={instructor._id} className="flex items-center gap-3 p-3 sm:p-4">
                <InstructorFace name={instructor.name} photoUrl={instructor.photoUrl} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium">{instructor.name}</span>
                    {instructor.hasAccount ? (
                      <Badge variant="success">
                        <IconUserCheck data-icon="inline-start" />
                        {t("account.active")}
                      </Badge>
                    ) : pendingCode(instructor) ? (
                      <Badge variant="muted">
                        <IconClock data-icon="inline-start" />
                        {t("account.pending")}
                      </Badge>
                    ) : null}
                    {!instructor.visible && (
                      <Badge variant="muted">
                        <IconEyeOff data-icon="inline-start" />
                        {t("hidden")}
                      </Badge>
                    )}
                  </div>
                  {instructor.title && <p className="truncate text-sm text-muted-foreground">{instructor.title}</p>}
                  <p className="text-xs text-muted-foreground">
                    {t("coursesCount", { count: instructor.courses, published: instructor.publishedCourses })}
                  </p>
                </div>

                {editable && (
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t("moveUp")}
                      disabled={index === 0 || reorder.isPending}
                      onClick={() => move(index, -1)}
                    >
                      <IconArrowUp />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t("moveDown")}
                      disabled={index === rows.length - 1 || reorder.isPending}
                      onClick={() => move(index, 1)}
                    >
                      <IconArrowDown />
                    </Button>
                    {manageTeam && !instructor.hasAccount && (
                      <Button size="icon-sm" variant="outline" aria-label={t("account.open")} title={t("account.open")} onClick={() => setAccount(instructor)}>
                        <IconKey />
                      </Button>
                    )}
                    <Button size="icon-sm" variant="outline" aria-label={t("edit")} onClick={() => setEditing(instructor)}>
                      <IconPencil />
                    </Button>
                    <Button size="icon-sm" variant="destructive" aria-label={t("delete")} onClick={() => destroy(instructor)}>
                      <IconTrash />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <TeacherAccountDialog
        instructor={account}
        renewInvitation={account ? (pendingCode(account)?._id ?? null) : null}
        onClose={() => setAccount(null)}
      />

      <InstructorDialog
        open={editing !== null}
        initial={editing === "new" ? null : editing}
        pending={save.isPending}
        error={save.error?.message}
        onClose={() => {
          save.reset();
          setEditing(null);
        }}
        onSubmit={(input) => save.mutate(input, { onSuccess: () => setEditing(null) })}
      />
    </div>
  );
}
