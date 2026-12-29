"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconBrandWhatsapp, IconMail, IconPhone, IconTrash } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { CONTACT_STATUSES, type ContactMessage, type ContactStatus, STATUS_BADGE, useContactMessageActions } from "../_hooks/use-support";
import { CONTACT_NOTE_MAX } from "@academyos/constants";

export function MessageSheet({ message, onChange, onClose }: { message: ContactMessage | null; onChange: (message: ContactMessage) => void; onClose: () => void }) {
  const locale = useLocale();
  const side = locale === "ar" ? "left" : "right";
  return (
    <Sheet open={Boolean(message)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={side} className="gap-0 data-[side=left]:w-full data-[side=left]:sm:max-w-xl data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        {message && <Body key={message._id} message={message} onChange={onChange} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function Body({ message, onChange, onClose }: { message: ContactMessage; onChange: (message: ContactMessage) => void; onClose: () => void }) {
  const t = useTranslations("support");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("SUPPORT_WRITE");
  const { update, remove } = useContactMessageActions();

  const [status, setStatus] = useState<ContactStatus>(message.status === "new" && canWrite ? "read" : message.status);
  const [note, setNote] = useState(message.note ?? "");
  const marked = useRef(false);

  useEffect(() => {
    if (!canWrite || message.status !== "new" || marked.current) return;
    marked.current = true;
    update.mutate({ id: message._id, status: "read" }, { onSuccess: onChange });
  }, [canWrite, message._id, message.status, update, onChange]);

  const when = (value: string | null) => (value ? format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" }) : "—");
  const dirty = status !== (message.status === "new" ? "read" : message.status) || note.trim() !== (message.note ?? "");
  const whatsapp = `https://wa.me/${message.phone.replace(/\D/g, "")}`;

  const save = () => update.mutate({ id: message._id, status, note: note.trim() }, { onSuccess: onChange });
  const destroy = async () => {
    const ok = await confirm({ title: t("sheet.deleteTitle"), description: t("sheet.deleteHint", { name: message.name }), confirmLabel: t("delete"), destructive: true });
    if (ok) remove.mutate(message._id, { onSuccess: onClose });
  };

  const rows: [string, React.ReactNode][] = [
    [
      t("col.email"),
      <span key="e" className="inline-flex items-center gap-1.5">
        <LtrText>{message.email}</LtrText>
        <CopyButton value={message.email} />
      </span>,
    ],
    [
      t("col.phone"),
      <span key="p" className="inline-flex items-center gap-1.5">
        <LtrText numeric>{message.phone}</LtrText>
        <CopyButton value={message.phone} />
      </span>,
    ],
    [t("sheet.language"), t(`sheet.locale.${message.locale === "en" ? "en" : "ar"}`)],
    [t("col.receivedAt"), when(message.createdAt)],
    ...(message.handledBy ? ([[t("sheet.handledBy"), `${message.handledBy.name} · ${when(message.handledAt)}`]] as [string, React.ReactNode][]) : []),
  ];

  return (
    <>
      <SheetHeader className="border-b p-5">
        <SheetTitle className="flex items-center gap-2 text-lg font-semibold">
          {message.name}
          <Badge variant={STATUS_BADGE[message.status]}>
            {message.status === "new" && <BadgeDot />}
            {t(`status.${message.status}`)}
          </Badge>
        </SheetTitle>
        <SheetDescription>{t("sheet.subtitle")}</SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("col.message")}</h3>
          <p className="whitespace-pre-wrap rounded-2xl border bg-muted/30 p-4 text-sm leading-7" dir="auto">
            {message.message}
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("sheet.reply")}</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" nativeButton={false} render={<a href={`mailto:${message.email}`} />}>
              <IconMail data-icon="inline-start" />
              {t("sheet.byEmail")}
            </Button>
            <Button variant="outline" size="sm" nativeButton={false} render={<a href={`tel:${message.phone}`} />}>
              <IconPhone data-icon="inline-start" />
              {t("sheet.byPhone")}
            </Button>
            <Button variant="outline" size="sm" nativeButton={false} render={<a href={whatsapp} target="_blank" rel="noreferrer" />}>
              <IconBrandWhatsapp data-icon="inline-start" />
              {t("sheet.byWhatsapp")}
            </Button>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("sheet.details")}</h3>
          <dl className="divide-y rounded-2xl border text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 truncate text-end">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {canWrite ? (
          <section className="space-y-4">
            <Field>
              <FieldLabel htmlFor="contact-status">{t("col.status")}</FieldLabel>
              <NativeSelect id="contact-status" value={status} onChange={(event) => setStatus(event.target.value as ContactStatus)}>
                {CONTACT_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {t(`status.${option}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="contact-note">{t("sheet.note")}</FieldLabel>
              <Textarea id="contact-note" rows={3} value={note} maxLength={CONTACT_NOTE_MAX} placeholder={t("sheet.notePlaceholder")} onChange={(event) => setNote(event.target.value)} />
              <p className="text-xs text-muted-foreground">{t("sheet.noteHint")}</p>
            </Field>
            {(update.error || remove.error) && <p className="text-sm text-destructive">{(update.error ?? remove.error)?.message}</p>}
          </section>
        ) : (
          message.note && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{t("sheet.note")}</h3>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{message.note}</p>
            </section>
          )
        )}
      </div>

      {canWrite && (
        <SheetFooter className="flex-row justify-between border-t p-4">
          <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={remove.isPending} onClick={destroy}>
            <IconTrash data-icon="inline-start" />
            {t("delete")}
          </Button>
          <Button onClick={save} disabled={!dirty || update.isPending}>
            {update.isPending && <Spinner />}
            {t("sheet.save")}
          </Button>
        </SheetFooter>
      )}
    </>
  );
}
