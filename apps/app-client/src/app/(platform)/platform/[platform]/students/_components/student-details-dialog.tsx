"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconBan, IconCalendar, IconClock, IconKey, IconMail, IconFileText, IconPhone, IconPlayerPlay } from "@easy-edu/icons";
import type { Icon } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { PlatformStudent } from "@/lib/types/platforms";

import { useStudentAccess } from "../_hooks/use-access";
import { GuardianEditor } from "./guardians/guardian-editor";
import { StudentProgress } from "./access/student-progress";

export function StudentDetailsDialog({
  student,
  editable,
  togglePending,
  onClose,
  onAccess,
  onToggle,
}: {
  student: PlatformStudent | null;
  editable: boolean;
  togglePending: boolean;
  onClose: () => void;
  onAccess: (student: PlatformStudent) => void;
  onToggle: (student: PlatformStudent) => void;
}) {
  return (
    <Dialog open={Boolean(student)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {student && (
          <DetailsBody
            student={student}
            editable={editable}
            togglePending={togglePending}
            onAccess={onAccess}
            onToggle={onToggle}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetailsBody({
  student,
  editable,
  togglePending,
  onAccess,
  onToggle,
}: {
  student: PlatformStudent;
  editable: boolean;
  togglePending: boolean;
  onAccess: (student: PlatformStudent) => void;
  onToggle: (student: PlatformStudent) => void;
}) {
  const t = useTranslations("students");
  const tAccess = useTranslations("access");
  const date = useDateFormat();
  const access = useStudentAccess(student._id);
  const { subdomain } = usePlatform();

  const name = student.displayName ?? student.fullname;
  const suspended = student.status === "SUSPENDED";
  const groups = access.data?.groups ?? [];

  return (
    <>
      <DialogHeader className="flex-row items-center gap-3 text-start">
        <UserAvatar name={name} tone={suspended ? "muted" : "brand"} size="lg" />
        <div className="min-w-0 space-y-1">
          <DialogTitle className="truncate">{name}</DialogTitle>
          {student.displayName && student.displayName !== student.fullname && (
            <DialogDescription className="truncate">{student.fullname}</DialogDescription>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={suspended ? "muted" : "default"}>{suspended ? t("suspended") : t("active")}</Badge>
            {student.blocked && (
              <Badge variant="destructive" title={t("blockedHint")}>
                <IconBan />
                {t("blocked")}
              </Badge>
            )}
          </div>
        </div>
      </DialogHeader>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border p-4 sm:grid-cols-2">
        <Detail icon={IconMail} label={t("colEmail")}>
          {student.email ? <LtrText>{student.email}</LtrText> : "—"}
        </Detail>
        <Detail icon={IconPhone} label={t("colPhone")}>
          {student.phone ? <LtrText>{student.phone}</LtrText> : t("noPhone")}
        </Detail>
        <Detail icon={IconCalendar} label={t("colJoined")}>
          <span data-num>{date.long(student.joinedAt)}</span>
        </Detail>
        <Detail icon={IconClock} label={t("colLastSeen")}>
          {student.lastSeenAt ? <span data-num>{date.long(student.lastSeenAt)}</span> : t("neverSeen")}
        </Detail>
      </dl>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{tAccess("studentGroups")}</h3>
        {access.isPending ? (
          <Skeleton className="h-7 w-40 rounded-full" />
        ) : groups.length ? (
          <div className="flex flex-wrap gap-2">
            {groups.map((group) => (
              <span key={group._id} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: group.color ?? "#64748b" }} />
                {group.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{tAccess("noStudentGroups")}</p>
        )}
        {(access.data?.memberships ?? []).length > 0 && (
          <ul className="space-y-1 text-xs text-muted-foreground">
            {(access.data?.memberships ?? []).map((period, index) => (
              <li key={index} className="flex flex-wrap gap-x-2">
                <span className="font-medium text-foreground">{period.groupName ?? tAccess("deletedGroup")}</span>
                <span data-num>
                  {period.source === "legacy" ? tAccess("beforeLog") : date.long(period.startsAt)}
                  {" — "}
                  {period.endsAt ? date.long(period.endsAt) : tAccess("untilNow")}
                </span>
                {period.endReason === "moved" && <span>{tAccess("moved")}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{t("guardianTitle")}</h3>
        <GuardianEditor studentId={student._id} editable={editable} />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{tAccess("progressTitle")}</h3>
        <StudentProgress studentId={student._id} />
      </section>

      <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
        <Button variant="outline" nativeButton={false} render={<Link href={platformHref(subdomain, `/students/${student._id}`)} />}>
          <IconFileText data-icon="inline-start" />
          {t("fullRecord")}
        </Button>
        <Button variant="outline" onClick={() => onAccess(student)}>
          <IconKey data-icon="inline-start" />
          {t("manageAccess")}
        </Button>
        {editable && (
          <Button variant={suspended ? "outline" : "destructive"} disabled={togglePending} onClick={() => onToggle(student)}>
            {suspended ? <IconPlayerPlay data-icon="inline-start" /> : <IconBan data-icon="inline-start" />}
            {suspended ? t("activate") : t("suspend")}
          </Button>
        )}
      </div>
    </>
  );
}

function Detail({ icon: IconComponent, label, children }: { icon: Icon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <IconComponent className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate text-sm font-medium">{children}</dd>
      </div>
    </div>
  );
}
