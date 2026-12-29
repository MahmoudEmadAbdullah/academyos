"use client";

import { useTranslations } from "next-intl";
import { IconBan } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import type { PlatformStudent } from "@/lib/types/platforms";

export function StudentCell({ student }: { student: PlatformStudent }) {
  const t = useTranslations("students");
  const suspended = student.status === "SUSPENDED";
  const name = student.displayName ?? student.fullname;

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <UserAvatar name={name} tone={suspended ? "muted" : "brand"} size="sm" />

      <div className="flex min-w-0 max-w-56 items-center gap-1.5">
        <p className="min-w-0 truncate font-medium">{name}</p>

        {student.blocked && (
          <Badge variant="destructive" title={t("blockedHint")}>
            <IconBan />
            {t("blocked")}
          </Badge>
        )}
      </div>
    </div>
  );
}
