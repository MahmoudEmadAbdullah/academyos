"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconX } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import type { PlatformStudent } from "@/lib/types/platforms";

import { useAccessActions, useStudentAccess, useStudentGroups } from "../../_hooks/use-access";
import { GrantForm } from "./grant-form";
import { GrantList } from "./grant-list";
import { StudentProgress } from "./student-progress";

export function StudentAccessDialog({
  student,
  editable,
  onClose,
}: {
  student: PlatformStudent | null;
  editable: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("access");

  return (
    <Dialog open={Boolean(student)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        {student && <AccessBody student={student} editable={editable} title={t("accessTitle", { name: student.displayName ?? student.fullname })} />}
      </DialogContent>
    </Dialog>
  );
}

function AccessBody({ student, editable, title }: { student: PlatformStudent; editable: boolean; title: string }) {
  const t = useTranslations("access");
  const access = useStudentAccess(student._id);
  const groups = useStudentGroups();
  const actions = useAccessActions();
  const [adding, setAdding] = useState("");

  const memberOf = new Set((access.data?.groups ?? []).map((group) => group._id));
  const available = (groups.data ?? []).filter((group) => !memberOf.has(group._id));

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      {access.isPending ? (
        <Skeleton className="h-40 rounded-lg" />
      ) : (
        <div className="space-y-5">
          <section className="space-y-2">
            <h3 className="text-sm font-medium">{t("progressTitle")}</h3>
            <StudentProgress studentId={student._id} />
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-medium">{t("studentGroups")}</h3>
            {access.data?.groups.length ? (
              <div className="flex flex-wrap gap-2">
                {access.data.groups.map((group) => (
                  <span key={group._id} className="inline-flex items-center gap-1.5 rounded-full border py-1 ps-2.5 pe-1 text-sm">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: group.color ?? "#64748b" }} />
                    {group.name}
                    {editable && (
                      <button
                        type="button"
                        aria-label={t("remove")}
                        disabled={actions.setMembers.isPending}
                        onClick={() => actions.setMembers.mutate({ group: group._id, students: [student._id], member: false })}
                        className="grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <IconX className="size-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("noStudentGroups")}</p>
            )}

            {editable && available.length > 0 && (
              <div className="flex gap-2">
                <NativeSelect value={adding} onChange={(event) => setAdding(event.target.value)} aria-label={t("chooseGroup")}>
                  <option value="">{t("chooseGroup")}</option>
                  {available.map((group) => (
                    <option key={group._id} value={group._id}>
                      {group.name}
                    </option>
                  ))}
                </NativeSelect>
                <Button
                  variant="outline"
                  disabled={!adding || actions.setMembers.isPending}
                  onClick={() =>
                    actions.setMembers.mutate(
                      { group: adding, students: [student._id], member: true },
                      { onSuccess: () => setAdding("") },
                    )
                  }
                >
                  {t("addToGroup")}
                </Button>
              </div>
            )}
          </section>

          <section className="space-y-2">
            <div>
              <h3 className="text-sm font-medium">{t("grants")}</h3>
              <p className="text-xs text-muted-foreground">{t("studentGrantsHint")}</p>
            </div>
            <GrantList
              grants={access.data?.grants ?? []}
              editable={editable}
              pending={actions.revoke.isPending}
              onRevoke={(id) => actions.revoke.mutate(id)}
            />
            {editable && (
              <GrantForm
                subject={{ student: student._id }}
                pending={actions.grant.isPending}
                error={actions.grant.error?.message}
                onGrant={(input, done) => actions.grant.mutate(input, { onSuccess: done })}
              />
            )}
          </section>
        </div>
      )}
    </>
  );
}
