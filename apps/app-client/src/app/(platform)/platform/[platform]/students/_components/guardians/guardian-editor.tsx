"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { GUARDIAN_RELATIONS, type Guardian, type GuardianRelation, useSaveStudentGuardian, useStudentGuardian } from "../../_hooks/use-guardians";
import { StudentGuardianLinks } from "./student-guardian-links";
import { usePlatform } from "@/components/providers/components/platform.provider";

export function GuardianEditor({ studentId, editable }: { studentId: string; editable: boolean }) {
  const t = useTranslations("guardians");
  const guardian = useStudentGuardian(studentId);
  const { scoped } = usePlatform();
  if (guardian.isPending) return <Skeleton className="h-24 rounded-xl" />;
  return (
    <div className="space-y-3">
      <GuardianForm key={JSON.stringify(guardian.data)} studentId={studentId} editable={editable} initial={guardian.data ?? null} t={t} />
      {!scoped && <StudentGuardianLinks studentId={studentId} suggestedEmail={guardian.data?.email ?? null} />}
    </div>
  );
}

function GuardianForm({ studentId, editable, initial, t }: { studentId: string; editable: boolean; initial: Guardian | null; t: ReturnType<typeof useTranslations> }) {
  const save = useSaveStudentGuardian(studentId);
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    relation: (initial?.relation ?? null) as GuardianRelation | null,
    phone: initial?.phone ?? "",
    email: initial?.email ?? "",
    consent: false,
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));
  const changed =
    form.name !== (initial?.name ?? "") || form.relation !== (initial?.relation ?? null) || form.phone !== (initial?.phone ?? "") || form.email !== (initial?.email ?? "");

  return (
    <form
      className="space-y-3 rounded-xl border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(form);
      }}
    >
      <fieldset disabled={!editable || save.isPending} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input value={form.name} onChange={(event) => set("name", event.target.value)} placeholder={t("name")} aria-label={t("name")} maxLength={80} />
        <NativeSelect value={form.relation ?? ""} onChange={(event) => set("relation", (event.target.value || null) as GuardianRelation | null)} aria-label={t("relation")}>
          <option value="">{t("relationNone")}</option>
          {GUARDIAN_RELATIONS.map((value) => (
            <option key={value} value={value}>
              {t(`relations.${value}`)}
            </option>
          ))}
        </NativeSelect>
        <Input value={form.phone} onChange={(event) => set("phone", event.target.value)} placeholder={t("phone")} aria-label={t("phone")} dir="ltr" inputMode="tel" />
        <Input value={form.email} onChange={(event) => set("email", event.target.value)} placeholder={t("email")} aria-label={t("email")} dir="ltr" type="email" />
      </fieldset>
      {initial?.optOutAt && <p className="text-sm text-warning">{t("optedOut")}</p>}
      {initial?.consentAt && !initial.optOutAt && <p className="text-xs text-muted-foreground">{t(initial.consentBy === "STUDENT" ? "consentByStudent" : "consentByStaff")}</p>}
      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={form.consent} onCheckedChange={(value) => set("consent", Boolean(value))} />
            <span>{t("consent")}</span>
          </label>
          <Button type="submit" size="sm" disabled={save.isPending || (!changed && !form.consent)}>
            {t("save")}
          </Button>
        </div>
      )}
      {save.error && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
      {save.isSuccess && <p className="text-sm text-success">{t("saved")}</p>}
    </form>
  );
}
