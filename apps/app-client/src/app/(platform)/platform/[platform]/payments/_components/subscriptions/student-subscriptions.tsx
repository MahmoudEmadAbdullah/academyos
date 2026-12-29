"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconPlus, IconRepeat } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { useStudentSubscriptions } from "../../_hooks/use-subscriptions";
import { SubscriptionDialog } from "./subscription-dialog";
import { SubscriptionCard } from "./subscription-parts";

export function StudentSubscriptions({ student, name, compact = false }: { student: string; name?: string; compact?: boolean }) {
  const t = useTranslations("subscriptions.student");
  const { can } = usePlatform();
  const manage = can("PLATFORM_TUITION_MANAGE");
  const allowed = manage || can("PLATFORM_TUITION_COLLECT");
  const subs = useStudentSubscriptions(allowed ? student : null);
  const [creating, setCreating] = useState(false);
  const [showPast, setShowPast] = useState(false);

  if (!allowed) return null;
  const rows = subs.data?.subscriptions ?? [];
  const live = rows.filter((row) => row.state !== "ended" && row.state !== "cancelled");
  const past = rows.filter((row) => row.state === "ended" || row.state === "cancelled");
  const shown = compact && !showPast ? live : [...live, ...past];

  return (
    <section className={cn("space-y-3", !compact && "rounded-3xl border bg-card p-5")}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex flex-1 basis-40 items-center gap-2 font-semibold">
          <IconRepeat className="size-5 text-icon" aria-hidden="true" />
          {t("title")}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          <IconPlus data-icon="inline-start" />
          {t("new")}
        </Button>
      </div>

      {subs.isPending ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : subs.error ? (
        <p className="text-sm text-destructive">{subs.error.message}</p>
      ) : !shown.length ? (
        <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{rows.length ? t("noneLive") : t("empty")}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((row) => (
            <SubscriptionCard key={row._id} row={row} manage={manage} statement />
          ))}
        </ul>
      )}
      {compact && past.length ? (
        <Button size="sm" variant="ghost" onClick={() => setShowPast((value) => !value)}>
          {showPast ? t("hidePast") : t("showPast", { count: past.length })}
        </Button>
      ) : null}

      {creating ? <SubscriptionDialog students={[{ _id: student, name: name ?? t("thisStudent") }]} onClose={() => setCreating(false)} /> : null}
    </section>
  );
}
