"use client";

import { useTranslations } from "next-intl";
import { IconInfinity, IconSchool, IconStack2 } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { Entitlement } from "@/lib/types/platforms";

export function GrantList({
  grants,
  editable,
  pending,
  onRevoke,
}: {
  grants: Entitlement[];
  editable: boolean;
  pending: boolean;
  onRevoke: (entitlement: string) => void;
}) {
  const t = useTranslations("access");
  const date = useDateFormat();
  const confirm = useConfirm();

  if (!grants.length) return <p className="text-sm text-muted-foreground">{t("noGrants")}</p>;

  return (
    <ul className="divide-y rounded-lg border">
      {grants.map((grant) => (
        <li key={grant._id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
          {grant.scope === "ALL" ? (
            <IconStack2 className="size-4 shrink-0 text-primary" />
          ) : (
            <IconSchool className="size-4 shrink-0 text-primary" />
          )}
          <span className="min-w-0 flex-1 truncate font-medium">
            {grant.scope === "ALL"
              ? t("scopeALL")
              : grant.scope === "COURSES"
                ? (grant.courses ?? []).map((row) => row.title).join(" · ") || "—"
                : (grant.course?.title ?? "—")}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            {grant.endsAt ? (
              t("untilDate", { date: date.long(grant.endsAt) })
            ) : (
              <>
                <IconInfinity className="size-3.5" />
                {t("forever")}
              </>
            )}
          </span>
          {editable && (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive"
              disabled={pending}
              onClick={async () => {
                const ok = await confirm({
                  title: t("revoke"),
                  description: t("revokeConfirm"),
                  confirmLabel: t("revoke"),
                  destructive: true,
                });
                if (ok) onRevoke(grant._id);
              }}
            >
              {t("revoke")}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
