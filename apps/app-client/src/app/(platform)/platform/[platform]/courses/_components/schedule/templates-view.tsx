"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCalendarClock, IconPencil, IconPlus, IconTrash } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";

import {
  type ScheduleTemplate,
  useScheduleTemplateActions,
  useScheduleTemplates,
  useTemplatePreview,
} from "../../_hooks/use-schedule-templates";
import { TemplateDialog } from "./template-dialog";

export function TemplatesView() {
  const t = useTranslations("schedule.templates");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = usePlatform();
  const editable = can("PLATFORM_SCHEDULE_MANAGE");
  const templates = useScheduleTemplates();
  const { save, publish, remove } = useScheduleTemplateActions();
  const [editing, setEditing] = useState<ScheduleTemplate | "new" | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);

  const weekday = (day: number) => format.dateTime(new Date(Date.UTC(2026, 10, 15 + day)), { weekday: "short", timeZone: "UTC" });

  const destroy = async (template: ScheduleTemplate) => {
    const ok = await confirm({
      title: t("deleteTitle", { title: template.title }),
      description: t("deleteHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) remove.mutate(template._id);
  };

  if (templates.isPending) return <Skeleton className="h-40 rounded-2xl" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="basis-72 text-sm text-muted-foreground">{t("intro")}</p>
        {editable && (
          <Button onClick={() => setEditing("new")}>
            <IconPlus data-icon="inline-start" />
            {t("new")}
          </Button>
        )}
      </div>

      {(templates.data ?? []).length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
          <IconCalendarClock className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <ul className="space-y-3">
          {(templates.data ?? []).map((template) => (
            <li key={template._id} className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 basis-64 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{template.title}</span>
                    <Badge variant={template.status === "PUBLISHED" ? "success" : "muted"}>
                      {template.status === "PUBLISHED" ? t("published", { version: template.version }) : t("draft")}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {template.slots.map((slot) => `${weekday(slot.weekday)} ${slot.start}`).join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {t("period", { from: template.startsOn, to: template.endsOn })}
                    {template.holidays.length ? ` · ${t("holidaysCount", { count: template.holidays.length })}` : ""}
                  </p>
                </div>
                {editable && (
                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => setPreviewing(previewing === template._id ? null : template._id)}>
                      {template.status === "PUBLISHED" ? t("republish") : t("previewPublish")}
                    </Button>
                    <Button size="icon-sm" variant="outline" aria-label={t("edit")} onClick={() => setEditing(template)}>
                      <IconPencil />
                    </Button>
                    <Button size="icon-sm" variant="destructive" aria-label={t("delete")} onClick={() => destroy(template)}>
                      <IconTrash />
                    </Button>
                  </div>
                )}
              </div>
              {previewing === template._id && (
                <PreviewPanel
                  id={template._id}
                  pending={publish.isPending}
                  error={publish.error?.message}
                  onPublish={() => publish.mutate(template._id, { onSuccess: () => setPreviewing(null) })}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <TemplateDialog
        open={editing !== null}
        initial={editing === "new" ? null : editing}
        pending={save.isPending}
        error={save.error?.message}
        onClose={() => {
          save.reset();
          setEditing(null);
        }}
        onSubmit={(input) =>
          save.mutate(input, {
            onSuccess: (row) => {
              setEditing(null);
              setPreviewing(row._id);
            },
          })
        }
      />
    </div>
  );
}

function PreviewPanel({ id, pending, error, onPublish }: { id: string; pending: boolean; error?: string | null; onPublish: () => void }) {
  const t = useTranslations("schedule.templates");
  const format = useFormatter();
  const preview = useTemplatePreview(id);
  const when = (iso: string) => format.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  if (preview.isPending) return <Skeleton className="h-20 rounded-xl" />;
  if (preview.error || !preview.data) return <p className="text-sm text-destructive">{preview.error?.message ?? t("previewError")}</p>;

  const { count, first, last, conflicts } = preview.data;
  const busy = conflicts.some((row) => row.kind === "room");
  return (
    <div className="space-y-3 rounded-xl bg-muted/40 p-3 text-sm">
      <p className="font-medium">
        {count ? t("previewCount", { count }) : t("previewNone")}
        {first && last ? <span className="font-normal text-muted-foreground"> · {t("previewRange", { first: when(first), last: when(last) })}</span> : null}
      </p>
      {conflicts.length > 0 && (
        <ul className="space-y-1">
          {conflicts.slice(0, 8).map((row, index) => (
            <li key={index} className={`flex items-start gap-2 ${row.kind === "room" ? "text-destructive" : "text-warning"}`}>
              <IconAlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {t(`conflict.${row.kind}`, { title: row.sessionTitle, at: when(row.startsAt) })}
            </li>
          ))}
          {conflicts.length > 8 && <li className="text-muted-foreground">{t("moreConflicts", { count: conflicts.length - 8 })}</li>}
        </ul>
      )}
      {error && <p className="text-destructive">{error}</p>}
      <Button size="sm" disabled={pending || busy || !count} onClick={onPublish}>
        {pending && <Spinner data-icon="inline-start" />}
        {t("publish", { count })}
      </Button>
    </div>
  );
}
