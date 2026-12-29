"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { IconAddressBook, IconEye, IconPlus, IconUserShare } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import {
  CONTACTS_PAGE_SIZE,
  CONTACT_SOURCES,
  CRM_LIMITS,
  useCreateCrmContact,
  useCrmContacts,
  useCrmTeam,
  type Contact,
  type ContactSource,
  type ContactView,
  type ContactsFilter,
} from "../_hooks/use-crm";
import { AssignDialog, Chips, ContactCell, ErrorAlert, LifecycleBadge, UrgencyBadge } from "./shared";

export function ContactsView() {
  const t = useTranslations("crm");
  const format = useFormatter();
  const date = useDateFormat();
  const { can } = useAdmin();
  const seesAll = can("CRM_ASSIGN") || can("CRM_TEAM");
  const [filter, setFilter] = useState<ContactsFilter>({ view: seesAll ? "pool" : "mine", search: "", source: null, owner: null, sort: "newest", page: 1 });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [assigning, setAssigning] = useState(false);
  const [creating, setCreating] = useState(false);
  const list = useCrmContacts(filter);
  const team = useCrmTeam(seesAll);
  const counts = list.data?.counts;
  const rows = list.data?.rows ?? [];

  const views: ContactView[] = seesAll ? ["pool", "waiting", "overdue", "mine", "all", "archived"] : ["mine", "pool", "waiting", "overdue"];
  const update = (patch: Partial<ContactsFilter>) => {
    setFilter((current) => ({ ...current, page: 1, ...patch }));
    setSelected(new Set());
  };
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOnPage = rows.length > 0 && rows.every((row) => selected.has(row.id));

  const columns: DataColumn<Contact>[] = [
    ...(can("CRM_ASSIGN")
      ? [
          {
            key: "select",
            label: (
              <Checkbox
                checked={allOnPage}
                aria-label={t("contacts.selectAll")}
                onCheckedChange={(value) => setSelected(value ? new Set(rows.map((row) => row.id)) : new Set())}
              />
            ),
            render: (row: Contact) => <Checkbox checked={selected.has(row.id)} aria-label={t("contacts.select")} onCheckedChange={() => toggle(row.id)} />,
            headClassName: "w-10",
          },
        ]
      : []),
    { key: "contact", label: t("col.contact"), primary: true, render: (row) => <ContactCell contact={row} /> },
    { key: "lifecycle", label: t("col.lifecycle"), render: (row) => <LifecycleBadge contact={row} /> },
    { key: "urgency", label: t("col.followUp"), render: (row) => <UrgencyBadge contact={row} /> },
    {
      key: "owner",
      label: t("col.owner"),
      render: (row) => (row.owner ? <span className="truncate">{row.owner.name}</span> : <Badge variant="warning">{t("unassigned")}</Badge>),
    },
    { key: "deal", label: t("col.deal"), render: (row) => (row.openDeal ? <Badge variant="muted">{t(`stage.${row.openDeal.stage}`)}</Badge> : "—") },
    { key: "source", label: t("col.source"), render: (row) => <span className="text-muted-foreground">{t(`source.${row.source}`)}</span> },
    { key: "created", label: t("col.created"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/crm/contacts/${row.id}`} />}>
          <IconEye data-icon="inline-start" />
          {t("open")}
        </Button>
      ),
    },
  ];

  const total = list.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / CONTACTS_PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chips
          options={views}
          value={filter.view}
          onChange={(view) => update({ view })}
          labelOf={(view) => t(`view.${view}`)}
          label={t("contacts.views")}
          countOf={(view) => (counts && view in counts ? counts[view as keyof typeof counts] : undefined)}
        />
        <div className="flex items-center gap-2">
          {can("CRM_ASSIGN") && selected.size > 0 && (
            <Button variant="outline" onClick={() => setAssigning(true)}>
              <IconUserShare data-icon="inline-start" />
              {t("contacts.assignSelected", { count: format.number(selected.size) })}
            </Button>
          )}
          {can("CRM_WRITE") && (
            <Button onClick={() => setCreating(true)}>
              <IconPlus data-icon="inline-start" />
              {t("contacts.add")}
            </Button>
          )}
        </div>
      </div>

      <ListCard
        toolbar={
          <>
            <ToolbarSearch value={filter.search} onValueChange={(search) => update({ search })} placeholder={t("contacts.searchPlaceholder")} />
            <div className="flex flex-wrap gap-2">
              <NativeSelect
                className="h-11 w-auto rounded-xl"
                value={filter.source ?? ""}
                aria-label={t("col.source")}
                onChange={(event) => update({ source: (event.target.value || null) as ContactSource | null })}
              >
                <option value="">{t("contacts.anySource")}</option>
                {CONTACT_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {t(`source.${source}`)}
                  </option>
                ))}
              </NativeSelect>
              {seesAll && (filter.view === "all" || filter.view === "waiting" || filter.view === "overdue" || filter.view === "archived") && (
                <NativeSelect className="h-11 w-auto rounded-xl" value={filter.owner ?? ""} aria-label={t("col.owner")} onChange={(event) => update({ owner: event.target.value || null })}>
                  <option value="">{t("contacts.anyOwner")}</option>
                  {(team.data?.reps ?? []).map((rep) => (
                    <option key={rep.userId} value={rep.userId}>
                      {rep.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
              <NativeSelect
                className="h-11 w-auto rounded-xl"
                value={filter.sort}
                aria-label={t("contacts.sort")}
                onChange={(event) => update({ sort: event.target.value as ContactsFilter["sort"] })}
              >
                <option value="newest">{t("sort.newest")}</option>
                <option value="sla">{t("sort.sla")}</option>
                <option value="next_task">{t("sort.next_task")}</option>
              </NativeSelect>
            </div>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(row) => row.id}
          isLoading={list.isPending}
          isFetching={list.isFetching}
          error={list.error}
          onRetry={() => list.refetch()}
          caption={t("contacts.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconAddressBook} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("contacts.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t(`contacts.emptyHint.${filter.view}`)}</p>
              </div>
            </div>
          }
          pagination={{ page: filter.page, limit: CONTACTS_PAGE_SIZE, totalItems: total, totalPages, hasPrev: filter.page > 1, hasNext: filter.page < totalPages }}
          onPageChange={(page) => setFilter((current) => ({ ...current, page }))}
        />
      </ListCard>

      <AssignDialog contactIds={[...selected]} open={assigning} onClose={() => setAssigning(false)} onDone={() => setSelected(new Set())} />
      <CreateContactDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function CreateContactDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("crm");
  const router = useRouter();
  const create = useCreateCrmContact();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const close = () => {
    setName("");
    setPhone("");
    setEmail("");
    setNotes("");
    create.reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <div className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("contacts.add")}</DialogTitle>
            <DialogDescription>{t("contacts.addHint")}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="crm-new-name">{t("field.name")}</FieldLabel>
              <Input id="crm-new-name" value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-new-phone">{t("field.phone")}</FieldLabel>
              <Input id="crm-new-phone" dir="ltr" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" />
              <FieldDescription>{t("field.phoneHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-new-email">{t("field.email")}</FieldLabel>
              <Input id="crm-new-email" dir="ltr" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="crm-new-notes">{t("field.notes")}</FieldLabel>
              <Textarea id="crm-new-notes" rows={3} maxLength={CRM_LIMITS.notes} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </Field>
          </FieldGroup>
          <ErrorAlert error={create.error} />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              disabled={!name.trim() || (!phone.trim() && !email.trim()) || create.isPending}
              onClick={() =>
                create.mutate(
                  { input: { name: name.trim(), phone: phone.trim() || null, email: email.trim() || null, notes: notes.trim() || null } },
                  {
                    onSuccess: (result) => {
                      close();
                      router.push(`/crm/contacts/${result.id}`);
                    },
                  },
                )
              }
            >
              {create.isPending && <Spinner />}
              {t("contacts.addConfirm")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
