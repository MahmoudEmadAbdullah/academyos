"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconBan, IconLockOpen, IconSchool, IconShieldCheck, IconUser } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { IconBadge } from "@/components/custom/icon-badge";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { useAtlasFormat } from "../_hooks/use-atlas-format";
import { type AtlasBan, useAtlasActions, useAtlasBans } from "../_hooks/use-atlas";
import { BanDialog } from "./ban-dialog";

export function BansView() {
  const t = useTranslations("atlas.bans");
  const f = useAtlasFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("ATLAS_WRITE");

  const [adding, setAdding] = useState(false);
  const bans = useAtlasBans();
  const { unban } = useAtlasActions();
  const rows = bans.data ?? [];

  const name = (row: AtlasBan) => row.targetName || t(row.kind === "USER" ? "deletedUser" : "deletedPlatform");
  const lift = async (row: AtlasBan) => {
    const ok = await confirm({ title: t("unbanTitle"), description: t("unbanHint", { name: name(row) }), confirmLabel: t("unban") });
    if (ok) unban.mutate(row._id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          canWrite && (
            <Button variant="destructive" onClick={() => setAdding(true)}>
              <IconBan />
              {t("add")}
            </Button>
          )
        }
      />

      {unban.error && (
        <p className="text-sm text-destructive" role="alert">
          {unban.error.message}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border bg-card">
        {bans.isPending ? (
          <div className="space-y-px">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-16 rounded-none" />
            ))}
          </div>
        ) : bans.isError ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconAlertTriangle} size="lg" />
            <p className="font-medium">{t("errorTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{bans.error.message}</p>
            <Button variant="outline" size="sm" onClick={() => bans.refetch()}>
              {t("retry")}
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconShieldCheck} size="lg" />
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        ) : (
          <ul className="divide-y">
            {rows.map((row) => {
              const Icon = row.kind === "USER" ? IconUser : IconSchool;
              return (
                <li key={row._id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
                  <div className="flex min-w-0 basis-64 items-center gap-3">
                    <Icon className="size-6 shrink-0 text-destructive" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{name(row)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t(`kind.${row.kind}`)}
                        {row.targetHint && (
                          <>
                            {" · "}
                            <LtrText>{row.targetHint}</LtrText>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <p className="min-w-0 flex-1 basis-72 text-sm" dir="auto">
                    {row.reason}
                  </p>

                  <div className="w-48 shrink-0 text-xs text-muted-foreground">
                    <p>{t("by", { name: row.bannedByName || t("deletedUser") })}</p>
                    <p className="whitespace-nowrap">{f.moment(row.createdAt)}</p>
                  </div>

                  {canWrite && (
                    <Button variant="outline" size="sm" disabled={unban.isPending} onClick={() => lift(row)}>
                      <IconLockOpen />
                      {t("unban")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <BanDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
