"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import {
  IconArchive,
  IconArrowBackUp,
  IconCalendarClock,
  IconCash,
  IconCheck,
  IconGitMerge,
  IconHandGrab,
  IconPencil,
  IconPlus,
  IconSchool,
  IconTrophy,
  IconUserShare,
  IconX,
} from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  CRM_LIMITS,
  DEAL_KINDS,
  DEAL_STAGES,
  LOST_REASONS,
  SEGMENTS,
  STUDENT_BANDS,
  TASK_KINDS,
  presetDue,
  toLocalInput,
  useCancelCrmTask,
  useClaimCrmContact,
  useCompleteCrmTask,
  useCreateCrmDeal,
  useCreateCrmTask,
  useCrmContact,
  useCrmContacts,
  useEditCrmActivity,
  useLoseCrmDeal,
  useMergeCrmContacts,
  useMoveCrmDeal,
  useRescheduleCrmTask,
  useSetCrmContactArchived,
  useUpdateCrmContact,
  useUpdateCrmDeal,
  type Activity,
  type ContactDetail,
  type Deal,
  type DealKind,
  type DealStage,
  type LostReason,
  type Task,
  type TaskKind,
} from "../_hooks/use-crm";
import { ActivityComposer, AssignDialog, CURRENCY, ErrorAlert, LifecycleBadge, ReachButtons, UrgencyBadge } from "./shared";

export function ContactDetailView({ id }: { id: string }) {
  const t = useTranslations("crm");
  const detail = useCrmContact(id);

  if (detail.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-[20rem_1fr_20rem]">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-96 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }
  if (detail.error || !detail.data) {
    return (
      <div className="space-y-4">
        <PageHeader title={t("contact.notFound")} />
        <ErrorAlert error={detail.error} />
        <Button variant="outline" nativeButton={false} render={<Link href="/crm/contacts" />}>
          {t("contact.back")}
        </Button>
      </div>
    );
  }
  return <Detail data={detail.data} />;
}

function Detail({ data }: { data: ContactDetail }) {
  const t = useTranslations("crm");
  const { can, user } = useAdmin();
  const confirm = useConfirm();
  const router = useRouter();
  const claim = useClaimCrmContact();
  const archive = useSetCrmContactArchived();
  const [assigning, setAssigning] = useState(false);
  const [merging, setMerging] = useState(false);
  const { contact } = data;
  const mine = contact.owner?.id === user._id;
  const writable = can("CRM_TEAM") || mine || !contact.owner;
  const openDeal = data.deals.find((deal) => deal.status === "open") ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {contact.name || "—"}
            <LifecycleBadge contact={contact} />
            {contact.archived && <Badge variant="muted">{t("archived")}</Badge>}
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {contact.owner ? t("contact.ownedBy", { name: contact.owner.name }) : t("unassigned")}
            <span aria-hidden="true">{t("sep")}</span>
            {t(`source.${contact.source}`)}
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {!contact.owner && can("CRM_WRITE") && (
              <Button onClick={() => claim.mutate({ id: contact.id })} disabled={claim.isPending}>
                {claim.isPending ? <Spinner /> : <IconHandGrab data-icon="inline-start" />}
                {t("contact.claim")}
              </Button>
            )}
            {can("CRM_ASSIGN") && (
              <Button variant="outline" onClick={() => setAssigning(true)}>
                <IconUserShare data-icon="inline-start" />
                {t("contact.assign")}
              </Button>
            )}
            {can("CRM_TEAM") && (
              <>
                <Button variant="outline" onClick={() => setMerging(true)}>
                  <IconGitMerge data-icon="inline-start" />
                  {t("contact.merge")}
                </Button>
                <Button
                  variant={contact.archived ? "outline" : "destructive"}
                  onClick={async () => {
                    const ok = await confirm({
                      title: contact.archived ? t("contact.unarchiveTitle") : t("contact.archiveTitle"),
                      description: contact.archived ? t("contact.unarchiveHint") : t("contact.archiveHint"),
                      confirmLabel: contact.archived ? t("contact.unarchive") : t("contact.archive"),
                      destructive: !contact.archived,
                    });
                    if (ok) archive.mutate({ id: contact.id, archived: !contact.archived });
                  }}
                >
                  {contact.archived ? <IconArrowBackUp data-icon="inline-start" /> : <IconArchive data-icon="inline-start" />}
                  {contact.archived ? t("contact.unarchive") : t("contact.archive")}
                </Button>
              </>
            )}
          </div>
        }
      />
      <ErrorAlert error={claim.error ?? archive.error} />

      <div className="grid items-start gap-4 lg:grid-cols-[20rem_1fr] 2xl:grid-cols-[20rem_1fr_22rem]">
        <div className="space-y-4">
          <IdentityCard data={data} />
          <QualificationCard data={data} writable={writable && can("CRM_WRITE")} />
          <PlatformsCard data={data} />
        </div>

        <div className="space-y-4">
          {can("CRM_WRITE") && writable && !contact.archived && (
            <Card title={t("composer.title")}>
              <ActivityComposer contactId={contact.id} dealId={openDeal?.id} />
            </Card>
          )}
          <Timeline data={data} />
        </div>

        <div className="space-y-4 lg:col-span-2 2xl:col-span-1">
          <TasksCard data={data} writable={writable && can("CRM_WRITE")} />
          <DealsCard data={data} writable={writable && can("CRM_WRITE")} />
        </div>
      </div>

      <AssignDialog contactIds={[contact.id]} open={assigning} onClose={() => setAssigning(false)} />
      <MergeDialog
        sourceId={contact.id}
        open={merging}
        onClose={() => setMerging(false)}
        onMerged={(target) => router.push(`/crm/contacts/${target}`)}
      />
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card">
      <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-end">{children}</span>
    </div>
  );
}

function IdentityCard({ data }: { data: ContactDetail }) {
  const t = useTranslations("crm");
  const date = useDateFormat();
  const { contact, account, sourceDetail } = data;
  return (
    <Card title={t("contact.identity")} action={<ReachButtons phone={contact.phone} />}>
      <div className="divide-y">
        <Row label={t("field.phone")}>{contact.phone ? <LtrText numeric>{contact.phone}</LtrText> : "—"}</Row>
        <Row label={t("field.email")}>{contact.email ? <LtrText className="break-all">{contact.email}</LtrText> : "—"}</Row>
        <Row label={t("col.followUp")}>
          <UrgencyBadge contact={contact} />
        </Row>
        <Row label={t("contact.joined")}>{date.long(account?.createdAt ?? contact.createdAt)}</Row>
        {account && <Row label={t("contact.lastSeen")}>{date.long(account.lastSeen)}</Row>}
        {sourceDetail.heardFrom && <Row label={t("contact.heardFrom")}>{t(`heardFrom.${sourceDetail.heardFrom}`)}</Row>}
        {sourceDetail.campaign && (
          <Row label={t("contact.campaign")}>
            <LtrText>{sourceDetail.campaign}</LtrText>
          </Row>
        )}
        {sourceDetail.referral && (
          <Row label={t("contact.referral")}>
            <LtrText className="font-mono">{sourceDetail.referral}</LtrText>
          </Row>
        )}
      </div>
    </Card>
  );
}

function QualificationCard({ data, writable }: { data: ContactDetail; writable: boolean }) {
  const t = useTranslations("crm");
  const update = useUpdateCrmContact();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(data.qualification);
  const [notes, setNotes] = useState(data.notes);
  const q = data.qualification;
  const complete = Boolean(q.segment && q.students && q.problem);

  return (
    <Card
      title={t("qualification.title")}
      action={
        writable &&
        !editing && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={t("edit")}
            onClick={() => {
              setForm(data.qualification);
              setNotes(data.notes);
              setEditing(true);
            }}
          >
            <IconPencil />
          </Button>
        )
      }
    >
      {editing ? (
        <div className="space-y-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="crm-segment">{t("qualification.segment")}</FieldLabel>
              <NativeSelect id="crm-segment" value={form.segment ?? ""} onChange={(event) => setForm({ ...form, segment: event.target.value || null })}>
                <option value="">—</option>
                {SEGMENTS.map((value) => (
                  <option key={value} value={value}>
                    {t(`segment.${value}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-students">{t("qualification.students")}</FieldLabel>
              <NativeSelect id="crm-students" value={form.students ?? ""} onChange={(event) => setForm({ ...form, students: event.target.value || null })}>
                <option value="">—</option>
                {STUDENT_BANDS.map((value) => (
                  <option key={value} value={value}>
                    {t(`students.${value}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-problem">{t("qualification.problem")}</FieldLabel>
              <Textarea id="crm-problem" rows={2} maxLength={CRM_LIMITS.problem} value={form.problem ?? ""} onChange={(event) => setForm({ ...form, problem: event.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-decision">{t("qualification.decisionMaker")}</FieldLabel>
              <NativeSelect
                id="crm-decision"
                value={form.decisionMaker === null ? "" : String(form.decisionMaker)}
                onChange={(event) => setForm({ ...form, decisionMaker: event.target.value === "" ? null : event.target.value === "true" })}
              >
                <option value="">—</option>
                <option value="true">{t("yes")}</option>
                <option value="false">{t("qualification.someoneElse")}</option>
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-notes">{t("field.notes")}</FieldLabel>
              <Textarea id="crm-notes" rows={3} maxLength={CRM_LIMITS.notes} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </Field>
          </FieldGroup>
          <ErrorAlert error={update.error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(false)}>
              {t("cancel")}
            </Button>
            <Button
              disabled={update.isPending}
              onClick={() =>
                update.mutate(
                  {
                    id: data.contact.id,
                    input: { segment: form.segment, students: form.students, problem: form.problem?.trim() || null, decisionMaker: form.decisionMaker, notes: notes.trim() },
                  },
                  { onSuccess: () => setEditing(false) },
                )
              }
            >
              {update.isPending && <Spinner />}
              {t("save")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {!complete && <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">{t("qualification.incomplete")}</p>}
          <div className="divide-y">
            <Row label={t("qualification.segment")}>{q.segment ? t(`segment.${q.segment}`) : "—"}</Row>
            <Row label={t("qualification.students")}>{q.students ? t(`students.${q.students}`) : "—"}</Row>
            <Row label={t("qualification.decisionMaker")}>{q.decisionMaker === null ? "—" : q.decisionMaker ? t("yes") : t("qualification.someoneElse")}</Row>
          </div>
          {q.problem && <p className="whitespace-pre-line rounded-lg bg-muted/50 p-3 text-sm">{q.problem}</p>}
          {data.notes && <p className="whitespace-pre-line text-sm text-muted-foreground">{data.notes}</p>}
        </div>
      )}
    </Card>
  );
}

function PlatformsCard({ data }: { data: ContactDetail }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();
  const paid = data.payments.filter((payment) => !payment.reversed);
  const total = paid.every((payment) => payment.cashMinor !== null) ? paid.reduce((sum, payment) => sum + (payment.cashMinor ?? 0), 0) : null;

  return (
    <Card title={t("contact.platforms")}>
      {data.platforms.length ? (
        <ul className="space-y-3">
          {data.platforms.map((platform) => (
            <li key={platform.id} className="rounded-xl border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{platform.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    <LtrText>{platform.subdomain}</LtrText>
                  </p>
                </div>
                {platform.stage && <Badge variant="muted">{t(`platformStage.${platform.stage}`)}</Badge>}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <IconSchool className="size-3.5" aria-hidden="true" />
                  {t("contact.courses", { count: format.number(platform.coursesPublished ?? 0) })}
                </span>
                <span>{t("contact.students", { count: format.number(platform.studentsTotal ?? 0) })}</span>
              </div>
              {platform.subscription && (
                <p className="mt-2 text-xs">
                  <Badge variant={platform.subscription.state === "paid" ? "success" : platform.subscription.state === "trial" ? "warning" : "destructive"}>
                    <BadgeDot />
                    {t(`subscription.${platform.subscription.state}`)}
                  </Badge>{" "}
                  {platform.subscription.planName}
                  {platform.subscription.state !== "expired" && `${t("sep")}${t("daysLeft", { days: format.number(platform.subscription.daysLeft) })}`}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{data.contact.userId ? t("contact.noPlatforms") : t("contact.noAccount")}</p>
      )}
      {paid.length > 0 && (
        <div className="mt-4 space-y-1 border-t pt-3">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <IconCash className="size-4" aria-hidden="true" />
            {t("contact.payments", { count: format.number(paid.length) })}
            {total !== null && <span className="ms-auto tabular-nums">{money(total, CURRENCY)}</span>}
          </p>
          <p className="text-xs text-muted-foreground">{t("contact.lastPayment", { date: date.long(paid[0].at) })}</p>
        </div>
      )}
    </Card>
  );
}

type TimelineItem =
  | { kind: "activity"; at: string; activity: Activity }
  | { kind: "inbound"; at: string; inbound: ContactDetail["inbounds"][number] }
  | { kind: "payment"; at: string; payment: ContactDetail["payments"][number] }
  | { kind: "system"; at: string; text: string };

function Timeline({ data }: { data: ContactDetail }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const now = useNow({ updateInterval: 60_000 });
  const [editing, setEditing] = useState<string | null>(null);

  const items = useMemo<TimelineItem[]>(() => {
    const list: TimelineItem[] = [
      ...data.activities.map((activity) => ({ kind: "activity" as const, at: activity.at, activity })),
      ...data.inbounds.map((inbound) => ({ kind: "inbound" as const, at: inbound.at, inbound })),
      ...data.payments.map((payment) => ({ kind: "payment" as const, at: payment.at, payment })),
      ...data.platforms.filter((platform) => platform.createdAt).map((platform) => ({ kind: "system" as const, at: platform.createdAt!, text: t("timeline.platformCreated", { name: platform.name }) })),
      ...data.history
        .filter((change) => change.field === "owner")
        .map((change) => ({
          kind: "system" as const,
          at: change.at,
          text: change.to ? t("timeline.assigned", { name: change.to, reason: change.reason ?? "" }) : t("timeline.unassigned", { reason: change.reason ?? "" }),
        })),
    ];
    if (data.account?.createdAt) list.push({ kind: "system", at: data.account.createdAt, text: t("timeline.signedUp") });
    return list.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [data, t]);

  return (
    <Card title={t("timeline.title")}>
      {items.length ? (
        <ol className="space-y-4">
          {items.map((item, index) => (
            <li key={`${item.kind}-${index}`} className="flex gap-3">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${item.kind === "activity" ? "bg-primary" : item.kind === "payment" ? "bg-success" : item.kind === "inbound" ? "bg-warning" : "bg-muted-foreground/40"}`} aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  {item.kind === "activity" && (
                    <>
                      <span className="font-medium">{t(`activityKind.${item.activity.kind}`)}</span>
                      {item.activity.outcome && <Badge variant={item.activity.outcome === "connected" || item.activity.outcome === "replied" ? "success" : "muted"}>{t(`outcome.${item.activity.outcome}`)}</Badge>}
                      <span className="text-muted-foreground">{item.activity.actor.name}</span>
                    </>
                  )}
                  {item.kind === "inbound" && (
                    <span className="font-medium">
                      {t(`inbound.${item.inbound.kind}`)}
                      {item.inbound.topic && ` — ${t(`topic.${item.inbound.topic}`)}`}
                    </span>
                  )}
                  {item.kind === "payment" && (
                    <span className="flex items-center gap-1.5 font-medium">
                      <IconTrophy className="size-4 text-success" aria-hidden="true" />
                      {item.payment.kind === "first" ? t("timeline.firstPayment") : t("timeline.payment")}
                      {item.payment.cashMinor !== null && <span className="tabular-nums">{money(item.payment.cashMinor, CURRENCY)}</span>}
                      {item.payment.reversed && <Badge variant="destructive">{t("timeline.reversed")}</Badge>}
                    </span>
                  )}
                  {item.kind === "system" && <span className="text-muted-foreground">{item.text}</span>}
                  <span className="ms-auto text-xs text-muted-foreground" title={new Date(item.at).toLocaleString()}>
                    {format.relativeTime(new Date(item.at), now)}
                  </span>
                </p>
                {item.kind === "activity" &&
                  (editing === item.activity.id ? (
                    <EditActivity activity={item.activity} onDone={() => setEditing(null)} />
                  ) : (
                    item.activity.body && (
                      <p className="whitespace-pre-line text-sm text-foreground/90">
                        {item.activity.body}
                        {item.activity.edited && <span className="ms-2 text-xs text-muted-foreground">{t("timeline.edited")}</span>}
                        {item.activity.editable && (
                          <button type="button" className="ms-2 text-xs text-primary hover:underline" onClick={() => setEditing(item.activity.id)}>
                            {t("edit")}
                          </button>
                        )}
                      </p>
                    )
                  ))}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{t("timeline.empty")}</p>
      )}
    </Card>
  );
}

function EditActivity({ activity, onDone }: { activity: Activity; onDone: () => void }) {
  const t = useTranslations("crm");
  const edit = useEditCrmActivity();
  const [body, setBody] = useState(activity.body);
  return (
    <div className="space-y-2">
      <Textarea rows={3} maxLength={CRM_LIMITS.body} value={body} onChange={(event) => setBody(event.target.value)} aria-label={t("composer.body")} />
      <ErrorAlert error={edit.error} />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button size="sm" disabled={edit.isPending} onClick={() => edit.mutate({ id: activity.id, body }, { onSuccess: onDone })}>
          {edit.isPending && <Spinner />}
          {t("save")}
        </Button>
      </div>
    </div>
  );
}

function TasksCard({ data, writable }: { data: ContactDetail; writable: boolean }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const complete = useCompleteCrmTask();
  const cancel = useCancelCrmTask();
  const [adding, setAdding] = useState(false);
  const [rescheduling, setRescheduling] = useState<Task | null>(null);
  const [closing, setClosing] = useState<Task | null>(null);

  return (
    <Card
      title={t("tasks.title")}
      action={
        writable && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <IconPlus data-icon="inline-start" />
            {t("tasks.add")}
          </Button>
        )
      }
    >
      {data.tasks.length ? (
        <ul className="space-y-2">
          {data.tasks.map((task) => (
            <li key={task.id} className="rounded-xl border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{task.title || t(`taskKind.${task.kind}`)}</p>
                  <p className={`text-xs ${task.overdue ? "text-destructive" : "text-muted-foreground"}`}>
                    {t(`taskKind.${task.kind}`)}
                    {t("sep")}
                    {format.relativeTime(new Date(task.dueAt), now)}
                  </p>
                </div>
                {writable && (
                  <div className="flex shrink-0 gap-1">
                    <Button size="icon-sm" variant="outline" aria-label={t("tasks.complete")} title={t("tasks.complete")} onClick={() => setClosing(task)}>
                      <IconCheck />
                    </Button>
                    <Button size="icon-sm" variant="outline" aria-label={t("tasks.reschedule")} title={t("tasks.reschedule")} onClick={() => setRescheduling(task)}>
                      <IconCalendarClock />
                    </Button>
                    <Button size="icon-sm" variant="outline" aria-label={t("tasks.cancel")} title={t("tasks.cancel")} onClick={() => cancel.mutate({ id: task.id })}>
                      <IconX />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("tasks.empty")}</p>
      )}
      <div className="mt-3">
        <ErrorAlert error={complete.error ?? cancel.error} />
      </div>

      <TaskDialog contactId={data.contact.id} open={adding} onClose={() => setAdding(false)} />
      <RescheduleDialog task={rescheduling} onClose={() => setRescheduling(null)} />
      <Dialog open={Boolean(closing)} onOpenChange={(next) => !next && setClosing(null)}>
        <DialogContent className="max-w-lg">
          {closing && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold">{t("tasks.completeTitle")}</DialogTitle>
                <DialogDescription>{t("tasks.completeHint")}</DialogDescription>
              </DialogHeader>
              <ActivityComposer contactId={data.contact.id} completeTaskId={closing.id} dealId={closing.dealId} onDone={() => setClosing(null)} compact />
              <div className="flex justify-start border-t pt-3">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={complete.isPending}
                  onClick={() => complete.mutate({ id: closing.id }, { onSuccess: () => setClosing(null) })}
                >
                  {t("tasks.completeWithoutLog")}
                </Button>
              </div>
              <ErrorAlert error={complete.error} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function TaskDialog({ contactId, open, onClose }: { contactId: string; open: boolean; onClose: () => void }) {
  const t = useTranslations("crm");
  const create = useCreateCrmTask();
  const [kind, setKind] = useState<TaskKind>("call");
  const [dueAt, setDueAt] = useState(() => toLocalInput(presetDue("tomorrow")));
  const [title, setTitle] = useState("");
  const close = () => {
    create.reset();
    setTitle("");
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("tasks.add")}</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="crm-task-kind">{t("tasks.kind")}</FieldLabel>
              <NativeSelect id="crm-task-kind" value={kind} onChange={(event) => setKind(event.target.value as TaskKind)}>
                {TASK_KINDS.map((value) => (
                  <option key={value} value={value}>
                    {t(`taskKind.${value}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-task-due">{t("tasks.dueAt")}</FieldLabel>
              <Input id="crm-task-due" type="datetime-local" dir="ltr" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-task-title">{t("tasks.titleField")}</FieldLabel>
              <Input id="crm-task-title" maxLength={CRM_LIMITS.taskTitle} value={title} onChange={(event) => setTitle(event.target.value)} />
            </Field>
          </FieldGroup>
          <ErrorAlert error={create.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              disabled={create.isPending}
              onClick={() => create.mutate({ input: { contactId, kind, dueAt: new Date(dueAt).toISOString(), title: title.trim() || null } }, { onSuccess: close })}
            >
              {create.isPending && <Spinner />}
              {t("save")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RescheduleDialog({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const t = useTranslations("crm");
  const reschedule = useRescheduleCrmTask();
  const [dueAt, setDueAt] = useState(() => toLocalInput(presetDue("tomorrow")));
  const close = () => {
    reschedule.reset();
    onClose();
  };
  return (
    <Dialog open={Boolean(task)} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-sm">
        {task && (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">{t("tasks.reschedule")}</DialogTitle>
            </DialogHeader>
            <Input type="datetime-local" dir="ltr" value={dueAt} onChange={(event) => setDueAt(event.target.value)} aria-label={t("tasks.dueAt")} />
            <div className="flex flex-wrap gap-1.5">
              {(["in4h", "tomorrow", "in3days", "nextWeek"] as const).map((preset) => (
                <Button key={preset} size="xs" variant="outline" onClick={() => setDueAt(toLocalInput(presetDue(preset)))}>
                  {t(`due.${preset}`)}
                </Button>
              ))}
            </div>
            <ErrorAlert error={reschedule.error} />
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t("cancel")}
              </Button>
              <Button disabled={reschedule.isPending} onClick={() => reschedule.mutate({ id: task.id, dueAt: new Date(dueAt).toISOString() }, { onSuccess: close })}>
                {reschedule.isPending && <Spinner />}
                {t("save")}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DealsCard({ data, writable }: { data: ContactDetail; writable: boolean }) {
  const t = useTranslations("crm");
  const money = useMoneyFormat();
  const date = useDateFormat();
  const [creating, setCreating] = useState(false);
  const open = data.deals.filter((deal) => deal.status === "open");
  const closed = data.deals.filter((deal) => deal.status !== "open");

  return (
    <Card
      title={t("deals.title")}
      action={
        writable && (
          <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
            <IconPlus data-icon="inline-start" />
            {t("deals.add")}
          </Button>
        )
      }
    >
      <div className="space-y-3">
        {open.map((deal) => (
          <OpenDeal key={deal.id} deal={deal} data={data} writable={writable} />
        ))}
        {!open.length && <p className="text-sm text-muted-foreground">{t("deals.empty")}</p>}
        {closed.length > 0 && (
          <ul className="space-y-1.5 border-t pt-3">
            {closed.map((deal) => (
              <li key={deal.id} className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant={deal.status === "won" ? "success" : "muted"}>{t(`dealStatus.${deal.status}`)}</Badge>
                <span>{t(`dealKind.${deal.kind}`)}</span>
                {deal.status === "won" && deal.wonAmountMinor !== null && <span className="tabular-nums">{money(deal.wonAmountMinor, CURRENCY)}</span>}
                {deal.status === "won" && deal.attribution && <span className="text-xs text-muted-foreground">{t(`attribution.${deal.attribution}`)}</span>}
                {deal.status === "lost" && deal.lostReason && <span className="text-xs text-muted-foreground">{t(`lostReason.${deal.lostReason}`)}</span>}
                <span className="ms-auto text-xs text-muted-foreground">{date.short(deal.closedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <CreateDealDialog data={data} open={creating} onClose={() => setCreating(false)} />
    </Card>
  );
}

function OpenDeal({ deal, data, writable }: { deal: Deal; data: ContactDetail; writable: boolean }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();
  const move = useMoveCrmDeal();
  const [editing, setEditing] = useState(false);
  const [losing, setLosing] = useState(false);

  return (
    <div className="space-y-3 rounded-xl border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{t(`dealKind.${deal.kind}`)}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{t("deals.probability", { value: format.number(deal.probability, { style: "percent" }) })}</span>
      </div>
      <NativeSelect
        value={deal.stage}
        disabled={!writable || move.isPending}
        aria-label={t("deals.stage")}
        onChange={(event) => move.mutate({ id: deal.id, stage: event.target.value as DealStage })}
      >
        {DEAL_STAGES.map((stage) => (
          <option key={stage} value={stage}>
            {t(`stage.${stage}`)}
          </option>
        ))}
      </NativeSelect>
      <ErrorAlert error={move.error} />
      <div className="divide-y text-sm">
        <Row label={t("deals.amount")}>{deal.amountMinor !== null ? money(deal.amountMinor, CURRENCY) : "—"}</Row>
        <Row label={t("deals.plan")}>{deal.targetPlan ? <LtrText>{deal.targetPlan}</LtrText> : "—"}</Row>
        <Row label={t("deals.expectedClose")}>{date.long(deal.expectedCloseAt)}</Row>
        {deal.platformId && <Row label={t("deals.platform")}>{data.platforms.find((platform) => platform.id === deal.platformId)?.name ?? "—"}</Row>}
      </div>
      {writable && (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <IconPencil data-icon="inline-start" />
            {t("edit")}
          </Button>
          <Button size="sm" variant="destructive" onClick={() => setLosing(true)}>
            {t("deals.lose")}
          </Button>
        </div>
      )}
      <EditDealDialog deal={deal} data={data} open={editing} onClose={() => setEditing(false)} />
      <LoseDealDialog deal={deal} open={losing} onClose={() => setLosing(false)} />
    </div>
  );
}

function DealFields({
  data,
  value,
  onChange,
}: {
  data: ContactDetail;
  value: { amount: string; targetPlan: string; expectedCloseAt: string; platformId: string };
  onChange: (value: { amount: string; targetPlan: string; expectedCloseAt: string; platformId: string }) => void;
}) {
  const t = useTranslations("crm");
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="crm-deal-amount">{t("deals.amountEgp")}</FieldLabel>
        <Input id="crm-deal-amount" dir="ltr" inputMode="decimal" value={value.amount} onChange={(event) => onChange({ ...value, amount: event.target.value })} />
      </Field>
      <Field>
        <FieldLabel htmlFor="crm-deal-plan">{t("deals.planKey")}</FieldLabel>
        <Input id="crm-deal-plan" dir="ltr" value={value.targetPlan} onChange={(event) => onChange({ ...value, targetPlan: event.target.value })} placeholder="kayan" />
      </Field>
      <Field>
        <FieldLabel htmlFor="crm-deal-close">{t("deals.expectedClose")}</FieldLabel>
        <Input id="crm-deal-close" type="date" dir="ltr" value={value.expectedCloseAt} onChange={(event) => onChange({ ...value, expectedCloseAt: event.target.value })} />
      </Field>
      {data.platforms.length > 0 && (
        <Field>
          <FieldLabel htmlFor="crm-deal-platform">{t("deals.platform")}</FieldLabel>
          <NativeSelect id="crm-deal-platform" value={value.platformId} onChange={(event) => onChange({ ...value, platformId: event.target.value })}>
            <option value="">—</option>
            {data.platforms.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
    </FieldGroup>
  );
}

const dealPayload = (value: { amount: string; targetPlan: string; expectedCloseAt: string; platformId: string }) => ({
  amountMinor: value.amount.trim() ? toMinor(value.amount) : null,
  targetPlan: value.targetPlan.trim() || null,
  expectedCloseAt: value.expectedCloseAt ? new Date(`${value.expectedCloseAt}T12:00:00`).toISOString() : null,
  platformId: value.platformId || null,
});

function CreateDealDialog({ data, open, onClose }: { data: ContactDetail; open: boolean; onClose: () => void }) {
  const t = useTranslations("crm");
  const create = useCreateCrmDeal();
  const [kind, setKind] = useState<DealKind>("new");
  const [fields, setFields] = useState({ amount: "", targetPlan: "", expectedCloseAt: "", platformId: "" });
  const [nextAt, setNextAt] = useState(() => toLocalInput(presetDue("tomorrow")));
  const needsNext = data.tasks.length === 0;
  const close = () => {
    create.reset();
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("deals.add")}</DialogTitle>
            <DialogDescription>{t("deals.addHint")}</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="crm-deal-kind">{t("deals.kind")}</FieldLabel>
            <NativeSelect id="crm-deal-kind" value={kind} onChange={(event) => setKind(event.target.value as DealKind)}>
              {DEAL_KINDS.map((value) => (
                <option key={value} value={value}>
                  {t(`dealKind.${value}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <DealFields data={data} value={fields} onChange={setFields} />
          {needsNext && (
            <Field>
              <FieldLabel htmlFor="crm-deal-next">{t("deals.nextStepAt")}</FieldLabel>
              <Input id="crm-deal-next" type="datetime-local" dir="ltr" value={nextAt} onChange={(event) => setNextAt(event.target.value)} />
            </Field>
          )}
          <ErrorAlert error={create.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              disabled={create.isPending}
              onClick={() =>
                create.mutate(
                  {
                    input: {
                      contactId: data.contact.id,
                      kind,
                      ...dealPayload(fields),
                      nextTask: needsNext ? { kind: "follow_up", dueAt: new Date(nextAt).toISOString() } : null,
                    },
                  },
                  { onSuccess: close },
                )
              }
            >
              {create.isPending && <Spinner />}
              {t("deals.addConfirm")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditDealDialog({ deal, data, open, onClose }: { deal: Deal; data: ContactDetail; open: boolean; onClose: () => void }) {
  const t = useTranslations("crm");
  const update = useUpdateCrmDeal();
  const initial = {
    amount: deal.amountMinor !== null ? String(deal.amountMinor / 100) : "",
    targetPlan: deal.targetPlan ?? "",
    expectedCloseAt: deal.expectedCloseAt ? deal.expectedCloseAt.slice(0, 10) : "",
    platformId: deal.platformId ?? "",
  };
  const [fields, setFields] = useState(initial);
  const close = () => {
    update.reset();
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setFields(initial) : close())}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("deals.edit")}</DialogTitle>
          </DialogHeader>
          <DealFields data={data} value={fields} onChange={setFields} />
          <ErrorAlert error={update.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button disabled={update.isPending} onClick={() => update.mutate({ id: deal.id, input: dealPayload(fields) }, { onSuccess: close })}>
              {update.isPending && <Spinner />}
              {t("save")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LoseDealDialog({ deal, open, onClose }: { deal: Deal; open: boolean; onClose: () => void }) {
  const t = useTranslations("crm");
  const lose = useLoseCrmDeal();
  const [reason, setReason] = useState<LostReason | "">("");
  const [note, setNote] = useState("");
  const close = () => {
    lose.reset();
    setReason("");
    setNote("");
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("deals.loseTitle")}</DialogTitle>
            <DialogDescription>{t("deals.loseHint")}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="crm-lost-reason">{t("deals.lostReason")}</FieldLabel>
              <NativeSelect id="crm-lost-reason" value={reason} onChange={(event) => setReason(event.target.value as LostReason)}>
                <option value="">{t("deals.chooseReason")}</option>
                {LOST_REASONS.map((value) => (
                  <option key={value} value={value}>
                    {t(`lostReason.${value}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-lost-note">{t("deals.lostNote")}</FieldLabel>
              <Textarea id="crm-lost-note" rows={2} maxLength={CRM_LIMITS.lostNote} value={note} onChange={(event) => setNote(event.target.value)} />
            </Field>
          </FieldGroup>
          <ErrorAlert error={lose.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" disabled={!reason || lose.isPending} onClick={() => reason && lose.mutate({ id: deal.id, input: { reason, note: note.trim() || null } }, { onSuccess: close })}>
              {lose.isPending && <Spinner />}
              {t("deals.lose")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MergeDialog({ sourceId, open, onClose, onMerged }: { sourceId: string; open: boolean; onClose: () => void; onMerged: (target: string) => void }) {
  const t = useTranslations("crm");
  const merge = useMergeCrmContacts();
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<string | null>(null);
  const results = useCrmContacts({ view: "all", search, source: null, owner: null, sort: "newest", page: 1 });
  const options = search.trim().length >= 3 ? (results.data?.rows ?? []).filter((row) => row.id !== sourceId).slice(0, 8) : [];
  const close = () => {
    merge.reset();
    setSearch("");
    setTarget(null);
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("merge.title")}</DialogTitle>
            <DialogDescription>{t("merge.hint")}</DialogDescription>
          </DialogHeader>
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("contacts.searchPlaceholder")} aria-label={t("merge.search")} />
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {options.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => setTarget(row.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-start text-sm ${target === row.id ? "border-primary bg-primary/5" : "hover:bg-muted"}`}
                >
                  <span className="font-medium">{row.name || "—"}</span>
                  <span className="block text-xs text-muted-foreground">
                    <LtrText>{row.phone ?? row.email ?? ""}</LtrText>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <ErrorAlert error={merge.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              disabled={!target || merge.isPending}
              onClick={() =>
                target &&
                merge.mutate(
                  { source: sourceId, target },
                  {
                    onSuccess: () => {
                      close();
                      onMerged(target);
                    },
                  },
                )
              }
            >
              {merge.isPending && <Spinner />}
              {t("merge.confirm")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
