"use client";

import { useTranslations } from "next-intl";
import { IconBan, IconDotsVertical, IconId, IconKey, IconPlayerPlay } from "@easy-edu/icons";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import type { PlatformStudent } from "@/lib/types/platforms";

export function StudentRowMenu({
  student,
  editable,
  pending,
  onDetails,
  onAccess,
  onToggle,
}: {
  student: PlatformStudent;
  editable: boolean;
  pending: boolean;
  onDetails: (student: PlatformStudent) => void;
  onAccess: (student: PlatformStudent) => void;
  onToggle: (student: PlatformStudent) => void;
}) {
  const t = useTranslations("students");
  const tAccess = useTranslations("access");
  const suspended = student.status === "SUSPENDED";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("rowActions", { name: student.displayName ?? student.fullname })}
        className="inline-grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted aria-expanded:text-foreground"
      >
        <IconDotsVertical className="size-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem onClick={() => onDetails(student)}>
          <IconId />
          {t("viewDetails")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onAccess(student)}>
          <IconKey />
          {tAccess("access")}
        </DropdownMenuItem>

        {editable && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant={suspended ? "default" : "destructive"}
              disabled={pending}
              onClick={() => onToggle(student)}
            >
              {suspended ? <IconPlayerPlay /> : <IconBan />}
              {suspended ? t("activate") : t("suspend")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
