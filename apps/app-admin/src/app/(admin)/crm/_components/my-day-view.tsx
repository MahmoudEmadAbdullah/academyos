"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconAlarm, IconChecklist, IconCircleCheck, IconHourglassLow, IconPhoneCall, IconSparkles, IconTrophy, IconUserQuestion, IconUsersGroup } from "@easy-edu/icons";
import type { TablerIcon } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { StatCard } from "@/components/custom/stat-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { useCrmMyDay, type Contact, type Task } from "../_hooks/use-crm";
import { ActivityComposer, ContactCell, CURRENCY, LifecycleBadge, ReachButtons, UrgencyBadge } from "./shared";

export function MyDayView() {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { can } = useAdmin();
  const day = useCrmMyDay();
  const [logging, setLogging] = useState<{ contact: Contact; task: Task | null } | null>(null);
  const stats = day.data?.stats;
  const canWrite = can("CRM_WRITE");

  const empty =
    day.data && !day.data.urgent.length && !day.data.tasks.length && !day.data.closingTrials.length && !day.data.untouched.length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("today.activities")} value={format.number(stats?.activitiesToday ?? 0)} hint={t("today.reached", { count: format.number(stats?.reachedToday ?? 0) })} icon={IconPhoneCall} loading={day.isPending} />
        <StatCard label={t("today.openDeals")} value={format.number(stats?.openDeals ?? 0)} icon={IconSparkles} loading={day.isPending} />
        <StatCard
          label={t("today.wonThisMonth")}
          value={format.number(stats?.wonThisMonth ?? 0)}
          hint={stats?.wonCashThisMonthMinor != null ? money(stats.wonCashThisMonthMinor, CURRENCY) : undefined}
          icon={IconTrophy}
          loading={day.isPending}
        />
        {can("CRM_ASSIGN") ? (
          <StatCard label={t("today.pool")} value={format.number(stats?.pool ?? 0)} icon={IconUsersGroup} tone={stats?.pool ? "warning" : "default"} loading={day.isPending} />
        ) : (
          <StatCard label={t("today.urgent")} value={format.number(day.data?.urgent.length ?? 0)} icon={IconAlarm} tone={day.data?.urgent.length ? "danger" : "default"} loading={day.isPending} />
        )}
      </div>

      {day.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : empty ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconBadge icon={IconCircleCheck} size="lg" />
          <div className="space-y-1">
            <p className="font-medium">{t("today.emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("today.emptyHint")}</p>
          </div>
          <Button variant="outline" nativeButton={false} render={<Link href="/crm/contacts" />}>
            {t("today.openContacts")}
          </Button>
        </div>
      ) : (
        <>
          <Section icon={IconAlarm} title={t("today.urgentTitle")} hint={t("today.urgentHint")} tone="danger" count={day.data?.urgent.length ?? 0}>
            {day.data?.urgent.map((contact) => (
              <ContactRow key={contact.id} contact={contact} onLog={canWrite ? () => setLogging({ contact, task: null }) : undefined} />
            ))}
          </Section>
          <Section icon={IconChecklist} title={t("today.tasksTitle")} hint={t("today.tasksHint")} count={day.data?.tasks.length ?? 0}>
            {day.data?.tasks.map(({ task, contact }) => (
              <ContactRow key={task.id} contact={contact} task={task} onLog={canWrite ? () => setLogging({ contact, task }) : undefined} />
            ))}
          </Section>
          <Section icon={IconHourglassLow} title={t("today.closingTitle")} hint={t("today.closingHint")} tone="warning" count={day.data?.closingTrials.length ?? 0}>
            {day.data?.closingTrials.map((contact) => (
              <ContactRow key={contact.id} contact={contact} onLog={canWrite ? () => setLogging({ contact, task: null }) : undefined} />
            ))}
          </Section>
          <Section icon={IconUserQuestion} title={t("today.untouchedTitle")} hint={t("today.untouchedHint")} count={day.data?.untouched.length ?? 0}>
            {day.data?.untouched.map((contact) => (
              <ContactRow key={contact.id} contact={contact} onLog={canWrite ? () => setLogging({ contact, task: null }) : undefined} />
            ))}
          </Section>
        </>
      )}

      <Dialog open={Boolean(logging)} onOpenChange={(next) => !next && setLogging(null)}>
        <DialogContent className="max-w-lg">
          {logging && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold">{t("composer.titleFor", { name: logging.contact.name || "—" })}</DialogTitle>
              </DialogHeader>
              {logging.task && <p className="text-sm text-muted-foreground">{t("composer.closesTask", { title: logging.task.title || t(`taskKind.${logging.task.kind}`) })}</p>}
              <ActivityComposer contactId={logging.contact.id} completeTaskId={logging.task?.id} dealId={logging.task?.dealId} onDone={() => setLogging(null)} compact />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Section({
  icon,
  title,
  hint,
  count,
  tone,
  children,
}: {
  icon: TablerIcon;
  title: string;
  hint: string;
  count: number;
  tone?: "danger" | "warning";
  children: React.ReactNode;
}) {
  const format = useFormatter();
  if (!count) return null;
  return (
    <section className="rounded-2xl border bg-card">
      <header className="flex items-start gap-3 border-b px-5 py-4">
        <IconBadge icon={icon} tone={tone === "danger" ? "danger" : "accent"} />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">
            {title} <span className="text-muted-foreground tabular-nums">({format.number(count)})</span>
          </h2>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
      </header>
      <ul className="divide-y">{children}</ul>
    </section>
  );
}

function ContactRow({ contact, task, onLog }: { contact: Contact; task?: Task; onLog?: () => void }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
      <div className="min-w-48 flex-1">
        <ContactCell contact={contact} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {task ? (
          <Badge variant={task.overdue ? "destructive" : "default"}>
            {t(`taskKind.${task.kind}`)}
            {task.title && ` — ${task.title}`}
            <span className="text-xs opacity-80">{format.relativeTime(new Date(task.dueAt), now)}</span>
          </Badge>
        ) : (
          <UrgencyBadge contact={contact} />
        )}
        <LifecycleBadge contact={contact} />
        {contact.openDeal && <Badge variant="muted">{t(`stage.${contact.openDeal.stage}`)}</Badge>}
      </div>
      <div className="flex items-center gap-1.5">
        <ReachButtons phone={contact.phone} />
        {onLog && (
          <Button size="sm" onClick={onLog}>
            {task ? t("today.logAndComplete") : t("today.log")}
          </Button>
        )}
        <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/crm/contacts/${contact.id}`} />}>
          {t("open")}
        </Button>
      </div>
    </li>
  );
}
