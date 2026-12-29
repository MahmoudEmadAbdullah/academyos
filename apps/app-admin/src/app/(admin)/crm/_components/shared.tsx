"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconAlertCircle, IconBrandWhatsapp, IconPhone } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import {
  ACTIVITY_KINDS,
  CRM_LIMITS,
  OUTCOMES_BY_KIND,
  TASK_KINDS,
  presetDue,
  toLocalInput,
  useAssignCrmContacts,
  useCrmTeam,
  useLogCrmActivity,
  type ActivityKind,
  type ActivityOutcome,
  type Contact,
  type Lifecycle,
  type TaskKind,
} from "../_hooks/use-crm";

export const CURRENCY = "EGP";

const LIFECYCLE_BADGE: Record<Lifecycle, "default" | "success" | "warning" | "muted" | "destructive"> = {
  lead: "muted",
  signed_up: "default",
  trial: "warning",
  customer: "success",
  expired: "destructive",
};

export function LifecycleBadge({ contact }: { contact: Pick<Contact, "lifecycle" | "daysLeft"> }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  return (
    <Badge variant={LIFECYCLE_BADGE[contact.lifecycle]}>
      <BadgeDot />
      {t(`lifecycle.${contact.lifecycle}`)}
      {contact.lifecycle === "trial" && contact.daysLeft !== null && <span className="tabular-nums">{t("daysLeft", { days: format.number(contact.daysLeft) })}</span>}
    </Badge>
  );
}

export function ContactCell({ contact }: { contact: Pick<Contact, "id" | "name" | "phone" | "email"> }) {
  const contactLine = contact.phone ?? contact.email ?? "";
  return (
    <Link href={`/crm/contacts/${contact.id}`} className="flex min-w-0 items-center gap-3 outline-none hover:underline focus-visible:underline">
      <UserAvatar name={contact.name || contactLine} shape="rounded" className="size-8" />
      <div className="min-w-0">
        <p className="truncate font-medium">{contact.name || "—"}</p>
        {contactLine && (
          <p className="truncate text-xs text-muted-foreground">
            <LtrText numeric={!!contact.phone}>{contactLine}</LtrText>
          </p>
        )}
      </div>
    </Link>
  );
}

export function UrgencyBadge({ contact }: { contact: Contact }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  if (contact.waitingSince) {
    const late = contact.waitingDueAt && new Date(contact.waitingDueAt) <= now;
    return (
      <Badge variant={late ? "destructive" : "warning"}>
        <BadgeDot />
        {t("urgency.waiting", { since: format.relativeTime(new Date(contact.waitingSince), now) })}
      </Badge>
    );
  }
  if (!contact.firstTouchAt && contact.slaDueAt) {
    const due = new Date(contact.slaDueAt);
    return (
      <Badge variant={contact.slaOverdue ? "destructive" : "muted"}>
        <BadgeDot />
        {contact.slaOverdue ? t("urgency.overdue", { since: format.relativeTime(due, now) }) : t("urgency.dueIn", { at: format.relativeTime(due, now) })}
      </Badge>
    );
  }
  return contact.lastTouchAt ? (
    <span className="text-xs text-muted-foreground">{t("urgency.lastTouch", { at: format.relativeTime(new Date(contact.lastTouchAt), now) })}</span>
  ) : (
    <span className="text-xs text-muted-foreground">—</span>
  );
}

export function ReachButtons({ phone }: { phone: string | null }) {
  const t = useTranslations("crm");
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  return (
    <span className="flex items-center gap-1">
      <Button size="icon-sm" variant="outline" aria-label={t("call")} title={t("call")} nativeButton={false} render={<a href={`tel:${phone}`} />}>
        <IconPhone />
      </Button>
      <Button
        size="icon-sm"
        variant="outline"
        aria-label={t("whatsapp")}
        title={t("whatsapp")}
        nativeButton={false}
        render={<a href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer noopener" />}
      >
        <IconBrandWhatsapp />
      </Button>
    </span>
  );
}

export function ErrorAlert({ error }: { error: Error | null | undefined }) {
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <IconAlertCircle />
      <AlertDescription>{error.message}</AlertDescription>
    </Alert>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  labelOf,
  label,
  countOf,
}: {
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  labelOf: (value: T) => string;
  label: string;
  countOf?: (value: T) => number | undefined;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const active = value === option;
        const count = countOf?.(option);
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option)}
            className={
              active
                ? "flex items-center gap-2 rounded-full border border-primary bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground transition-colors"
                : "flex items-center gap-2 rounded-full border bg-background px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            {labelOf(option)}
            {count !== undefined && (
              <span className={active ? "rounded-full bg-white/20 px-1.5 text-xs tabular-nums" : "rounded-full bg-muted px-1.5 text-xs tabular-nums"}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AssignDialog({ contactIds, open, onClose, onDone }: { contactIds: string[]; open: boolean; onClose: () => void; onDone?: () => void }) {
  const t = useTranslations("crm");
  const team = useCrmTeam(open);
  const assign = useAssignCrmContacts();
  const [owner, setOwner] = useState<string>("");
  const reps = (team.data?.reps ?? []).filter((rep) => rep.active);

  const close = () => {
    setOwner("");
    assign.reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("assign.title")}</DialogTitle>
            <DialogDescription>{t("assign.hint", { count: contactIds.length })}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="crm-assign-owner">{t("assign.owner")}</FieldLabel>
              <NativeSelect id="crm-assign-owner" value={owner} disabled={team.isPending} onChange={(event) => setOwner(event.target.value)}>
                <option value="">{t("assign.choose")}</option>
                {reps.map((rep) => (
                  <option key={rep.userId} value={rep.userId}>
                    {rep.away ? t("assign.awayOption", { name: rep.name }) : t("assign.repOption", { name: rep.name, open: rep.openContacts })}
                  </option>
                ))}
                <option value="__pool">{t("assign.toPool")}</option>
              </NativeSelect>
            </Field>
            {!team.isPending && !reps.length && <p className="text-sm text-muted-foreground">{t("assign.noReps")}</p>}
          </FieldGroup>
          <ErrorAlert error={assign.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              disabled={!owner || assign.isPending}
              onClick={() =>
                assign.mutate(
                  { input: { contactIds, owner: owner === "__pool" ? null : owner } },
                  {
                    onSuccess: () => {
                      onDone?.();
                      close();
                    },
                  },
                )
              }
            >
              {assign.isPending && <Spinner />}
              {t("assign.confirm")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const DUE_PRESETS = ["in4h", "tomorrow", "in3days", "nextWeek"] as const;

export function ActivityComposer({
  contactId,
  completeTaskId,
  dealId,
  onDone,
  compact,
}: {
  contactId: string;
  completeTaskId?: string | null;
  dealId?: string | null;
  onDone?: () => void;
  compact?: boolean;
}) {
  const t = useTranslations("crm");
  const log = useLogCrmActivity();
  const [kind, setKind] = useState<ActivityKind>("call");
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);
  const [body, setBody] = useState("");
  const [withNext, setWithNext] = useState(true);
  const [nextKind, setNextKind] = useState<TaskKind>("follow_up");
  const [nextAt, setNextAt] = useState(() => toLocalInput(presetDue("tomorrow")));
  const [nextTitle, setNextTitle] = useState("");

  const outcomes = kind === "note" ? [] : OUTCOMES_BY_KIND[kind];
  const ready = kind === "note" ? body.trim().length > 0 : outcome !== null;
  const minDue = useMemo(() => toLocalInput(new Date()), []);

  const reset = () => {
    setOutcome(null);
    setBody("");
    setNextTitle("");
    setNextAt(toLocalInput(presetDue("tomorrow")));
  };

  const submit = () =>
    log.mutate(
      {
        input: {
          contactId,
          kind,
          outcome: kind === "note" ? null : outcome,
          body: body.trim() || null,
          dealId: dealId ?? null,
          completeTaskId: completeTaskId ?? null,
          nextTask: withNext ? { kind: nextKind, dueAt: new Date(nextAt).toISOString(), title: nextTitle.trim() || null, dealId: dealId ?? null } : null,
        },
      },
      {
        onSuccess: () => {
          reset();
          onDone?.();
        },
      },
    );

  return (
    <div className="space-y-4">
      <Chips
        options={ACTIVITY_KINDS}
        value={kind}
        onChange={(value) => {
          setKind(value);
          setOutcome(null);
        }}
        labelOf={(value) => t(`activityKind.${value}`)}
        label={t("composer.kind")}
      />
      {outcomes.length > 0 && (
        <Chips options={outcomes} value={outcome} onChange={setOutcome} labelOf={(value) => t(`outcome.${value}`)} label={t("composer.outcome")} />
      )}
      <Textarea
        rows={compact ? 2 : 3}
        maxLength={CRM_LIMITS.body}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={kind === "note" ? t("composer.notePlaceholder") : t("composer.bodyPlaceholder")}
        aria-label={t("composer.body")}
      />

      <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <Checkbox checked={withNext} onCheckedChange={(value) => setWithNext(Boolean(value))} />
          {t("composer.nextStep")}
        </label>
        {withNext && (
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <NativeSelect value={nextKind} onChange={(event) => setNextKind(event.target.value as TaskKind)} aria-label={t("composer.nextKind")}>
              {TASK_KINDS.map((value) => (
                <option key={value} value={value}>
                  {t(`taskKind.${value}`)}
                </option>
              ))}
            </NativeSelect>
            <Input type="datetime-local" dir="ltr" min={minDue} value={nextAt} onChange={(event) => setNextAt(event.target.value)} aria-label={t("composer.nextAt")} />
            <div className="flex flex-wrap gap-1.5 sm:col-span-2">
              {DUE_PRESETS.map((preset) => (
                <Button key={preset} size="xs" variant="outline" onClick={() => setNextAt(toLocalInput(presetDue(preset)))}>
                  {t(`due.${preset}`)}
                </Button>
              ))}
            </div>
            <Input
              className="sm:col-span-2"
              maxLength={CRM_LIMITS.taskTitle}
              value={nextTitle}
              onChange={(event) => setNextTitle(event.target.value)}
              placeholder={t("composer.nextTitle")}
              aria-label={t("composer.nextTitle")}
            />
          </div>
        )}
      </div>

      <ErrorAlert error={log.error} />
      <div className="flex justify-end">
        <Button disabled={!ready || log.isPending} onClick={submit}>
          {log.isPending && <Spinner />}
          {completeTaskId ? t("composer.saveAndComplete") : t("composer.save")}
        </Button>
      </div>
    </div>
  );
}
