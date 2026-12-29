"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  IconAlertCircle,
  IconArrowDown,
  IconArrowRight,
  IconArrowUp,
  IconChevronDown,
  IconExternalLink,
  IconFileText,
  IconLanguage,
  IconPlus,
  IconSparkles,
  IconTrash,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useTranslations } from "next-intl";

import { IconBadge } from "@/components/custom/icon-badge";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@academyos/frontend-shared/components/ui/collapsible";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { platformHref } from "@/lib/utils/platform-path";

import {
  LEGAL_LIMITS,
  type LegalPageInput,
  type PlatformLegalKey,
  type PlatformLegalRow,
  useLegalTemplate,
  usePlatformLegalPages,
  useSaveLegalPage,
  useSetLegalPublished,
} from "../_hooks/use-platform-legal";
import { useTranslationTarget } from "./translation-target";

const toInput = (row: PlatformLegalRow): LegalPageInput => ({
  key: row.key,
  title: row.page?.title ?? "",
  headline: row.page?.headline ?? "",
  lead: row.page?.lead ?? "",
  sections: row.page?.sections.map((section) => ({ id: section.id, title: section.title, body: section.body })) ?? [],
});

export function LegalEditor({ pageKey }: { pageKey: PlatformLegalKey }) {
  const t = useTranslations("legalPages");
  const pages = usePlatformLegalPages();
  const row = pages.data?.pages.find((item) => item.key === pageKey);

  if (pages.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72 rounded-xl" />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (pages.isError || !row || !pages.data) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconFileText} size="lg" tone="danger" />
        <div className="space-y-1">
          <p className="font-medium">{t("loadFailed")}</p>
          {pages.error && <p className="max-w-sm text-sm text-muted-foreground">{pages.error.message}</p>}
        </div>
        <Button variant="outline" onClick={() => pages.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  return <Body key={row.page?.contentUpdatedAt ?? "new"} row={row} locale={pages.data.locale} />;
}

function Body({ row, locale }: { row: PlatformLegalRow; locale: string }) {
  const t = useTranslations("legalPages");
  const date = useDateFormat();
  const confirm = useConfirm();
  const { platform, subdomain, can } = usePlatform();
  const { target } = useTranslationTarget();
  const canWrite = can("PLATFORM_LEGAL_WRITE");
  const save = useSaveLegalPage();
  const setPublished = useSetLegalPublished();
  const template = useLegalTemplate();

  const [draft, setDraft] = useState<LegalPageInput>(() => toInput(row));
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const dir = locale === "en" ? "ltr" : "rtl";
  const page = row.page;

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toInput(row)), [draft, row]);
  const problems = useMemo(() => {
    const list: string[] = [];
    if (!draft.title.trim() || !draft.headline.trim()) list.push(t("problem.head"));
    const missing = draft.sections.flatMap((section, index) => (section.title.trim() && section.body.trim() ? [] : [index + 1]));
    if (missing.length) list.push(t("problem.sections", { list: missing.join("، ") }));
    if (!draft.sections.length) list.push(t("problem.empty"));
    return list;
  }, [draft, t]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setHead = (field: "title" | "headline" | "lead", value: string) => setDraft((current) => ({ ...current, [field]: value }));
  const setSection = (index: number, field: "title" | "body", value: string) =>
    setDraft((current) => ({ ...current, sections: current.sections.map((section, i) => (i === index ? { ...section, [field]: value } : section)) }));
  const move = (index: number, step: -1 | 1) => {
    setDraft((current) => {
      const sections = [...current.sections];
      [sections[index], sections[index + step]] = [sections[index + step], sections[index]];
      return { ...current, sections };
    });
    setOpen((current) => new Set([...current].map((value) => (value === index ? index + step : value === index + step ? index : value))));
  };
  const remove = async (index: number) => {
    const name = draft.sections[index].title || t("untitled");
    const ok = await confirm({ title: t("removeTitle"), description: t("removeHint", { name }), confirmLabel: t("remove"), destructive: true });
    if (!ok) return;
    setDraft((current) => ({ ...current, sections: current.sections.filter((_, i) => i !== index) }));
    setOpen((current) => new Set([...current].filter((value) => value !== index).map((value) => (value > index ? value - 1 : value))));
  };
  const add = () => {
    setDraft((current) => ({ ...current, sections: [...current.sections, { id: null, title: "", body: "" }] }));
    setOpen((current) => new Set(current).add(draft.sections.length));
  };
  const toggle = (index: number, next: boolean) =>
    setOpen((current) => {
      const copy = new Set(current);
      if (next) copy.add(index);
      else copy.delete(index);
      return copy;
    });

  const fillTemplate = async () => {
    const hasText = draft.title.trim() || draft.sections.length > 0;
    if (hasText) {
      const ok = await confirm({ title: t("templateTitle"), description: t("templateHint"), confirmLabel: t("templateConfirm") });
      if (!ok) return;
    }
    const copy = await template.mutateAsync(row.key);
    setDraft({ key: row.key, title: copy.title, headline: copy.headline, lead: copy.lead, sections: copy.sections.map((section) => ({ id: null, ...section })) });
    setOpen(new Set());
  };

  const siteUrl = `${platform.url.replace(/\/$/, "")}${row.href}`;
  const backHref = platformHref(subdomain, "/settings/legal");

  return (
    <div className="space-y-6 pb-24">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <IconArrowRight className="size-4 ltr:rotate-180" />
            {t("back")}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{t(`name.${row.key}`)}</h1>
            {page ? (
              <Badge variant={page.published ? "success" : "warning"}>{page.published ? t("status.published") : t("status.hidden")}</Badge>
            ) : (
              <Badge variant="muted">{t("status.empty")}</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {page ? t("updated", { date: date.long(page.contentUpdatedAt), by: page.updatedBy?.name ?? "—" }) : t(`hint.${row.key}`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {page && (
            <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
              <Switch
                checked={page.published}
                disabled={!canWrite || setPublished.isPending || dirty}
                onCheckedChange={(published) => setPublished.mutate({ key: row.key, published })}
              />
              {t("publishLabel")}
            </label>
          )}
          {page?.published && (
            <Button variant="outline" nativeButton={false} render={<a href={siteUrl} target="_blank" rel="noopener noreferrer" />}>
              <IconExternalLink data-icon="inline-start" />
              {t("viewOnSite")}
            </Button>
          )}
        </div>
      </header>

      {dirty && page && <p className="text-xs text-muted-foreground">{t("publishAfterSave")}</p>}
      {setPublished.error && (
        <Alert variant="destructive">
          <AlertDescription>{setPublished.error.message}</AlertDescription>
        </Alert>
      )}

      {canWrite && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
          <div className="flex min-w-0 items-start gap-3">
            <IconBadge icon={IconSparkles} size="md" />
            <div className="min-w-0">
              <p className="font-medium">{t("templateCardTitle")}</p>
              <p className="text-sm text-muted-foreground">{t("templateCardHint")}</p>
            </div>
          </div>
          <Button variant={draft.sections.length ? "outline" : "default"} disabled={template.isPending} onClick={fillTemplate}>
            {template.isPending && <Spinner />}
            {draft.sections.length ? t("templateReplace") : t("templateStart")}
          </Button>
          {template.error && <p className="w-full text-sm text-destructive">{template.error.message}</p>}
        </section>
      )}

      {target && page && (
        <Alert>
          <IconLanguage />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{t("translateHint", { language: target.language.nativeName })}</span>
            <Link className="font-medium text-primary hover:underline" href={platformHref(subdomain, `/settings/translations/legal/${row.key}`)}>
              {t("translateLink")}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold">{t("head.title")}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("head.hint")}</p>
        </div>
        <TextField label={t("head.name")} value={draft.title} max={LEGAL_LIMITS.title} dir={dir} disabled={!canWrite} onChange={(value) => setHead("title", value)} />
        <TextField label={t("head.headline")} hint={t("head.headlineHint")} value={draft.headline} max={LEGAL_LIMITS.title} dir={dir} disabled={!canWrite} onChange={(value) => setHead("headline", value)} />
        <TextField label={t("head.lead")} value={draft.lead} max={LEGAL_LIMITS.lead} dir={dir} rows={3} disabled={!canWrite} onChange={(value) => setHead("lead", value)} />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{t("sections.title", { count: draft.sections.length })}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t("sections.format")}</p>
          </div>
          {draft.sections.length > 1 && (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setOpen(new Set(draft.sections.map((_, index) => index)))}>
                {t("expandAll")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setOpen(new Set())}>
                {t("collapseAll")}
              </Button>
            </div>
          )}
        </div>

        {draft.sections.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-14 text-center">
            <IconBadge icon={IconFileText} size="lg" />
            <div className="space-y-1">
              <p className="font-medium">{t("emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </div>
        )}

        <ol className="space-y-3">
          {draft.sections.map((section, index) => {
            const complete = Boolean(section.title.trim() && section.body.trim());
            return (
              <li key={section.id ?? `new-${index}`}>
                <Collapsible open={open.has(index)} onOpenChange={(next) => toggle(index, next)} className={cn("rounded-2xl border bg-card", !complete && "border-destructive/50")}>
                  <div className="flex items-center gap-3 p-3 ps-4">
                    <span className="inline-grid min-w-8 place-items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                    <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span className="min-w-0 flex-1 truncate font-medium" dir={dir}>
                        {section.title || t("untitled")}
                      </span>
                      {!complete && <IconAlertCircle className="size-4 shrink-0 text-destructive" aria-label={t("incomplete")} />}
                      <IconChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open.has(index) && "rotate-180")} />
                    </CollapsibleTrigger>
                    {canWrite && (
                      <div className="flex shrink-0 items-center">
                        <Button variant="ghost" size="icon" aria-label={t("moveUp")} disabled={index === 0} onClick={() => move(index, -1)}>
                          <IconArrowUp />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={t("moveDown")} disabled={index === draft.sections.length - 1} onClick={() => move(index, 1)}>
                          <IconArrowDown />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={t("remove")} className="text-destructive hover:text-destructive" onClick={() => remove(index)}>
                          <IconTrash />
                        </Button>
                      </div>
                    )}
                  </div>
                  <CollapsibleContent className="space-y-4 border-t p-4">
                    <TextField label={t("section.title")} value={section.title} max={LEGAL_LIMITS.title} dir={dir} disabled={!canWrite} onChange={(value) => setSection(index, "title", value)} />
                    <TextField label={t("section.body")} value={section.body} max={LEGAL_LIMITS.body} dir={dir} rows={10} counter disabled={!canWrite} onChange={(value) => setSection(index, "body", value)} />
                  </CollapsibleContent>
                </Collapsible>
              </li>
            );
          })}
        </ol>

        {canWrite && draft.sections.length < LEGAL_LIMITS.sections && (
          <Button variant="outline" onClick={add}>
            <IconPlus data-icon="inline-start" />
            {t("addSection")}
          </Button>
        )}
      </section>

      {canWrite && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 p-3 ps-4 shadow-lg backdrop-blur">
          <div className="min-w-0 text-sm">
            {save.error ? (
              <p className="text-destructive">{save.error.message}</p>
            ) : problems.length && (dirty || !page) ? (
              <p className="text-destructive">{problems.join(" · ")}</p>
            ) : (
              <p className="text-muted-foreground">{dirty ? t("unsaved") : page ? t("saved") : t("notSaved")}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!dirty || save.isPending} onClick={() => setDraft(toInput(row))}>
              {t("discard")}
            </Button>
            <Button disabled={!dirty || problems.length > 0 || save.isPending} onClick={() => save.mutate(draft)}>
              {save.isPending && <Spinner />}
              {page ? t("save") : t("saveFirst")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function TextField({
  label,
  hint,
  value,
  max,
  dir,
  rows,
  counter,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  max: number;
  dir: "rtl" | "ltr";
  rows?: number;
  counter?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const props = { dir, value, maxLength: max, disabled, "aria-label": label } as const;
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {rows ? (
        <Textarea {...props} rows={rows} className="leading-7" onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input {...props} onChange={(event) => onChange(event.target.value)} />
      )}
      {(hint || counter) && (
        <p className="flex justify-between gap-3 text-xs text-muted-foreground">
          <span>{hint}</span>
          {counter && (
            <span className="tabular-nums">
              {value.length} / {max}
            </span>
          )}
        </p>
      )}
    </Field>
  );
}
