"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { useGuardianMessages, useGuardianSettings, useSaveGuardianSettings } from "../../_hooks/use-guardians";
import { GuardianRequests } from "./guardian-requests";
import { DailyReports } from "./daily-reports";

const STATUS_VARIANT = { SENT: "default", DELIVERED: "success", READ: "success", FAILED: "destructive", SKIPPED: "muted" } as const;

export function GuardiansView() {
  const t = useTranslations("guardians");
  const format = useFormatter();
  const { can } = usePlatform();
  const settings = useGuardianSettings();
  const save = useSaveGuardianSettings();
  const [page, setPage] = useState(1);
  const messages = useGuardianMessages(page);
  const editable = can("PLATFORM_STUDENTS_WRITE");

  return (
    <div className="space-y-5">
      <GuardianRequests />
      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <h2 className="font-semibold">{t("settingsTitle")}</h2>
        {settings.isPending ? (
          <Skeleton className="h-16 rounded-xl" />
        ) : settings.data ? (
          <>
            {(["examResults", "monthly"] as const).map((key) => (
              <label key={key} className="flex items-start gap-3 text-sm">
                <Switch checked={settings.data![key]} disabled={!editable || save.isPending} onCheckedChange={(value) => save.mutate({ [key]: value })} />
                <span>
                  <span className="font-medium">{t(`${key}.title`)}</span>
                  <span className="block text-muted-foreground">{t(`${key}.hint`)}</span>
                </span>
              </label>
            ))}
            <ContactPhone key={settings.data.contactPhone ?? ""} saved={settings.data.contactPhone} editable={editable} pending={save.isPending} onSave={(contactPhone) => save.mutate({ contactPhone })} />
            <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">{settings.data.whatsapp ? t("channelWhatsapp") : t("channelEmail")}</p>
          </>
        ) : null}
        {save.error && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
      </section>

      <DailyReports settings={settings.data ?? undefined} editable={editable} pending={save.isPending} onSave={(input) => save.mutate(input)} />

      <section className="rounded-2xl border bg-card">
        <h2 className="border-b px-5 py-4 font-semibold">{t("logTitle")}</h2>
        {messages.isPending ? (
          <Skeleton className="m-5 h-24 rounded-xl" />
        ) : !messages.data?.data.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">{t("logEmpty")}</p>
        ) : (
          <>
            <ul className="divide-y">
              {messages.data.data.map((row) => (
                <li key={row._id} className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm">
                  <span className="font-medium">{row.name ?? t("unnamed")}</span>
                  <span className="text-muted-foreground">· {t(`kind.${row.kind}`)}</span>
                  {row.channel && <span className="text-muted-foreground">· {t(`channel.${row.channel}`)}</span>}
                  <Badge variant={STATUS_VARIANT[row.status]} className="ms-auto">{t(`status.${row.status}`)}</Badge>
                  {row.createdAt && <span className="text-xs text-muted-foreground">{format.dateTime(new Date(row.createdAt), { dateStyle: "short", timeStyle: "short" })}</span>}
                </li>
              ))}
            </ul>
            <div className="p-4">
              <DataPager pagination={messages.data.pagination} onPageChange={setPage} pageSizeOptions={[30]} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}

const localPhone = (phone: string | null) => (phone?.startsWith("+20") ? `0${phone.slice(3)}` : (phone ?? ""));

function ContactPhone({ saved, editable, pending, onSave }: { saved: string | null; editable: boolean; pending: boolean; onSave: (value: string | null) => void }) {
  const t = useTranslations("guardians");
  const [value, setValue] = useState(localPhone(saved));
  const changed = value.trim() !== localPhone(saved);

  return (
    <div className="space-y-2 text-sm">
      <label htmlFor="guardian-contact" className="font-medium">
        {t("contact.title")}
      </label>
      <p className="text-muted-foreground">{t("contact.hint")}</p>
      <div className="flex flex-wrap gap-2">
        <Input
          id="guardian-contact"
          dir="ltr"
          inputMode="tel"
          className="max-w-xs"
          value={value}
          disabled={!editable}
          placeholder="01xxxxxxxxx"
          onChange={(event) => setValue(event.target.value)}
        />
        {editable && (
          <Button variant="outline" disabled={!changed || pending} onClick={() => onSave(value.trim() || null)}>
            {t("contact.save")}
          </Button>
        )}
      </div>
    </div>
  );
}
