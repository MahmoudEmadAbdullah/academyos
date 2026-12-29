"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconPencil, IconRoute, IconUserPlus, IconUsersGroup } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { CONTACT_SOURCES, useAddCrmRep, useCrmRepCandidates, useCrmTeam, useUpdateCrmRep, type Rep } from "../_hooks/use-crm";
import { ErrorAlert } from "./shared";

export function TeamView() {
  const t = useTranslations("crm");
  const format = useFormatter();
  const date = useDateFormat();
  const { can } = useAdmin();
  const team = useCrmTeam();
  const update = useUpdateCrmRep();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Rep | null>(null);
  const settings = team.data?.settings;
  const writable = can("CRM_SETTINGS");

  const columns: DataColumn<Rep>[] = [
    {
      key: "name",
      label: t("team.member"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name || "—"}</p>
          {row.email && <p className="truncate text-xs text-muted-foreground">{row.email}</p>}
        </div>
      ),
    },
    {
      key: "state",
      label: t("team.state"),
      render: (row) => (
        <Badge variant={!row.active ? "muted" : row.away ? "warning" : "success"}>
          <BadgeDot />
          {!row.active ? t("team.inactive") : row.away ? t("team.awayUntil", { date: date.short(row.awayUntil) }) : t("team.active")}
        </Badge>
      ),
    },
    { key: "open", label: t("team.openContacts"), render: (row) => <span className="tabular-nums">{format.number(row.openContacts)}</span> },
    { key: "today", label: t("team.assignedToday"), render: (row) => <span className="tabular-nums">{format.number(row.assignedToday)}{row.dailyCapacity ? ` / ${format.number(row.dailyCapacity)}` : ""}</span> },
    {
      key: "overdue",
      label: t("team.overdue"),
      render: (row) => (
        <span className={`tabular-nums ${row.overdueContacts + row.overdueTasks ? "text-destructive" : ""}`}>
          {format.number(row.overdueContacts)} {t("team.contactsShort")}
          {t("sep")}
          {format.number(row.overdueTasks)} {t("team.tasksShort")}
        </span>
      ),
    },
    { key: "weight", label: t("team.weight"), render: (row) => <span className="tabular-nums">{format.number(row.weight)}</span> },
    ...(writable
      ? [
          {
            key: "actions",
            label: "",
            actions: true,
            render: (row: Rep) => (
              <div className="flex items-center gap-2">
                <Switch checked={row.active} aria-label={t("team.toggle")} disabled={update.isPending} onCheckedChange={(active) => update.mutate({ id: row.id, input: { active } })} />
                <Button size="sm" variant="outline" onClick={() => setEditing(row)}>
                  <IconPencil data-icon="inline-start" />
                  {t("edit")}
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {settings && (
        <Alert>
          <IconRoute />
          <AlertDescription className="space-y-1">
            <p className="font-medium text-foreground">{settings.autoAssign ? t("team.autoOn") : t("team.autoOff")}</p>
            <p>{settings.autoAssign ? t("team.autoOnHint", { count: settings.activeReps }) : t("team.autoOffHint")}</p>
          </AlertDescription>
        </Alert>
      )}

      {settings && (
        <section className="grid gap-4 rounded-2xl border bg-card p-5 md:grid-cols-2">
          <div className="space-y-1">
            <h2 className="font-semibold">{t("team.hours")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("team.hoursValue", {
                days: settings.businessHours.days.map((day) => t(`weekday.${day}`)).join("، "),
                start: format.number(settings.businessHours.startHour),
                end: format.number(settings.businessHours.endHour),
              })}
            </p>
          </div>
          <div className="space-y-1">
            <h2 className="font-semibold">{t("team.sla")}</h2>
            <ul className="text-sm text-muted-foreground">
              {CONTACT_SOURCES.map((source) => (
                <li key={source}>
                  {t(`source.${source}`)}: <SlaText minutes={settings.slaMinutes[source]} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <ErrorAlert error={update.error} />
      <ListCard
        toolbar={
          writable && (
            <div className="flex w-full justify-end">
              <Button onClick={() => setAdding(true)}>
                <IconUserPlus data-icon="inline-start" />
                {t("team.add")}
              </Button>
            </div>
          )
        }
      >
        <DataTable
          columns={columns}
          data={team.data?.reps ?? []}
          rowKey={(row) => row.id}
          isLoading={team.isPending}
          error={team.error}
          onRetry={() => team.refetch()}
          caption={t("team.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconUsersGroup} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("team.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("team.emptyHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>

      <AddRepDialog open={adding} onClose={() => setAdding(false)} />
      <EditRepDialog rep={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function SlaText({ minutes }: { minutes: number }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  return <>{minutes < 60 ? t("minutes", { count: format.number(minutes) }) : t("hours", { count: format.number(minutes / 60) })}</>;
}

function AddRepDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("crm");
  const candidates = useCrmRepCandidates(open);
  const add = useAddCrmRep();
  const [userId, setUserId] = useState("");
  const close = () => {
    add.reset();
    setUserId("");
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("team.add")}</DialogTitle>
            <DialogDescription>{t("team.addHint")}</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="crm-rep-user">{t("team.member")}</FieldLabel>
            <NativeSelect id="crm-rep-user" value={userId} disabled={candidates.isPending} onChange={(event) => setUserId(event.target.value)}>
              <option value="">{t("assign.choose")}</option>
              {(candidates.data ?? []).map((candidate) => (
                <option key={candidate.userId} value={candidate.userId}>
                  {candidate.name}
                  {candidate.email ? ` (${candidate.email})` : ""}
                </option>
              ))}
            </NativeSelect>
            {!candidates.isPending && !candidates.data?.length && <FieldDescription>{t("team.noCandidates")}</FieldDescription>}
          </Field>
          <ErrorAlert error={add.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button disabled={!userId || add.isPending} onClick={() => add.mutate({ userId }, { onSuccess: close })}>
              {add.isPending && <Spinner />}
              {t("team.addConfirm")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditRepDialog({ rep, onClose }: { rep: Rep | null; onClose: () => void }) {
  const t = useTranslations("crm");
  const update = useUpdateCrmRep();
  const [weight, setWeight] = useState("1");
  const [capacity, setCapacity] = useState("");
  const [awayUntil, setAwayUntil] = useState("");
  const [loaded, setLoaded] = useState<string | null>(null);
  if (rep && loaded !== rep.id) {
    setLoaded(rep.id);
    setWeight(String(rep.weight));
    setCapacity(rep.dailyCapacity ? String(rep.dailyCapacity) : "");
    setAwayUntil(rep.awayUntil ? rep.awayUntil.slice(0, 10) : "");
  }
  const close = () => {
    update.reset();
    setLoaded(null);
    onClose();
  };
  return (
    <Dialog open={Boolean(rep)} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        {rep && (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">{rep.name}</DialogTitle>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="crm-rep-weight">{t("team.weight")}</FieldLabel>
                <Input id="crm-rep-weight" type="number" min={0} max={10} dir="ltr" value={weight} onChange={(event) => setWeight(event.target.value)} />
                <FieldDescription>{t("team.weightHint")}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="crm-rep-cap">{t("team.capacity")}</FieldLabel>
                <Input id="crm-rep-cap" type="number" min={1} max={1000} dir="ltr" value={capacity} onChange={(event) => setCapacity(event.target.value)} />
                <FieldDescription>{t("team.capacityHint")}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="crm-rep-away">{t("team.away")}</FieldLabel>
                <Input id="crm-rep-away" type="date" dir="ltr" value={awayUntil} onChange={(event) => setAwayUntil(event.target.value)} />
                <FieldDescription>{t("team.awayHint")}</FieldDescription>
              </Field>
            </FieldGroup>
            <ErrorAlert error={update.error} />
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t("cancel")}
              </Button>
              <Button
                disabled={update.isPending}
                onClick={() =>
                  update.mutate(
                    {
                      id: rep.id,
                      input: {
                        weight: Number(weight) || 0,
                        dailyCapacity: capacity ? Number(capacity) : null,
                        awayUntil: awayUntil ? new Date(`${awayUntil}T23:59:00`).toISOString() : null,
                      },
                    },
                    { onSuccess: close },
                  )
                }
              >
                {update.isPending && <Spinner />}
                {t("save")}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
