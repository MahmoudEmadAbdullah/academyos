"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldDescription, FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import type { EntitlementScope } from "@/lib/types/platforms";

import { usePlatformCourses } from "../../../courses/_hooks/use-platform-courses";
import { endOfDay, type GrantInput } from "../../_hooks/use-access";

export function GrantForm({
  subject,
  pending,
  error,
  onGrant,
}: {
  subject: { student: string } | { group: string };
  pending: boolean;
  error?: string | null;
  onGrant: (input: GrantInput, done: () => void) => void;
}) {
  const t = useTranslations("access");
  const courses = usePlatformCourses({ limit: 100 });

  const [scope, setScope] = useState<EntitlementScope>("ALL");
  const [course, setCourse] = useState("");
  const [until, setUntil] = useState("");

  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const ready = scope === "ALL" || Boolean(course);

  return (
    <form
      className="space-y-3 rounded-lg border border-dashed p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        onGrant(
          { ...subject, scope, ...(scope === "COURSE" ? { course } : {}), endsAt: until ? endOfDay(until) : null },
          () => {
            setCourse("");
            setUntil("");
          },
        );
      }}
    >
      <div className="flex flex-wrap gap-2" role="radiogroup">
        {(["ALL", "COURSE"] as const).map((option) => (
          <label
            key={option}
            className={cn(
              "cursor-pointer rounded-md border px-3 py-1.5 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              scope === option ? "border-primary bg-primary/5 font-medium" : "text-muted-foreground",
            )}
          >
            <input
              type="radio"
              name="grant-scope"
              className="sr-only"
              checked={scope === option}
              onChange={() => setScope(option)}
            />
            {t(`scope${option}`)}
          </label>
        ))}
      </div>

      {scope === "ALL" ? (
        <p className="text-xs text-muted-foreground">{t("scopeALLHint")}</p>
      ) : (
        <NativeSelect value={course} onChange={(event) => setCourse(event.target.value)} aria-label={t("chooseCourse")}>
          <option value="">{t("chooseCourse")}</option>
          {(courses.data?.data ?? []).map((row) => (
            <option key={row._id} value={row._id}>
              {row.title}
            </option>
          ))}
        </NativeSelect>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">{t("until")}</span>
          <Input type="date" min={today} value={until} onChange={(event) => setUntil(event.target.value)} className="w-44" />
        </label>
        <Button type="submit" disabled={!ready || pending} className="ms-auto">
          {pending ? t("saving") : t("grant")}
        </Button>
      </div>
      <FieldDescription>{t("untilHint")}</FieldDescription>
      {error && <FieldError>{error}</FieldError>}
    </form>
  );
}
