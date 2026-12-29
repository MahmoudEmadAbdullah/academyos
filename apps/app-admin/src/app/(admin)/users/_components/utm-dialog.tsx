"use client";

import { useTranslations } from "next-intl";
import { IconRadar2 } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import type { ListedUser, UserUtm } from "../_hooks/use-users";

const FIELDS: (keyof UserUtm)[] = ["source", "medium", "campaign", "content", "term", "adset"];

export function UtmDialog({ user, onClose }: { user: ListedUser | null; onClose: () => void }) {
  const t = useTranslations("users.utm");
  const filled = user ? FIELDS.filter((field) => user.utm?.[field]) : [];

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {user && (
          <>
            <DialogHeader className="gap-1">
              <DialogTitle className="flex items-center gap-2.5 text-lg font-semibold">
                <IconRadar2 className="size-5 shrink-0 text-primary" aria-hidden="true" />
                {t("title")}
              </DialogTitle>
              <DialogDescription>{user.fullname}</DialogDescription>
            </DialogHeader>

            <div>
              <p className="flex items-center justify-between text-xs text-muted-foreground">
                {t("completeness")}
                <span className="font-semibold tabular-nums text-primary" dir="ltr">
                  {filled.length} / {FIELDS.length}
                </span>
              </p>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label={t("completeness")}
                aria-valuemin={0}
                aria-valuemax={FIELDS.length}
                aria-valuenow={filled.length}
              >
                <div className="h-full rounded-full bg-primary" style={{ width: `${(filled.length / FIELDS.length) * 100}%` }} />
              </div>
            </div>

            {filled.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-14 text-center">
                <IconBadge icon={IconRadar2} size="lg" />
                <div className="space-y-1">
                  <p className="font-medium">{t("emptyTitle")}</p>
                  <p className="max-w-sm text-sm text-muted-foreground">{t("empty")}</p>
                </div>
              </div>
            ) : (
              <dl className="divide-y rounded-2xl border text-sm">
                {FIELDS.map((field) => (
                  <div key={field} className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">{t(`field.${field}`)}</dt>
                    <dd className="min-w-0 truncate text-end font-medium" dir="auto" title={user.utm?.[field] ?? undefined}>
                      {user.utm?.[field] ?? <span className="font-normal text-muted-foreground">—</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
