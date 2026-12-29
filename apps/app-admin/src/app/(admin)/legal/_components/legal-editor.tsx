"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertCircle, IconArrowDown, IconArrowUp, IconChevronDown, IconExternalLink, IconFileText, IconPlus, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@academyos/frontend-shared/components/ui/collapsible";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { LANDING_URL } from "@/lib/constants/site.constant";

import { LEGAL_SITE_PATHS } from "../_lib/legal-pages";
import { LEGAL_LIMITS, type LegalPage, type LegalPageInput, type LegalPageKey, type Localized, useLegalPage, useSaveLegalPage } from "../_hooks/use-legal";

const EMPTY: Localized = { ar: "", en: "" };
const filled = (text: Localized) => Boolean(text.ar.trim() && text.en.trim());
const toInput = (page: LegalPage): LegalPageInput => ({ key: page.key, title: page.title, headline: page.headline, lead: page.lead, sections: page.sections });

export function LegalEditor({ pageKey }: { pageKey: LegalPageKey }) {
  const t = useTranslations("legal");
  const page = useLegalPage(pageKey);

  if (page.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72 rounded-xl" />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (page.isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconFileText} size="lg" tone="danger" />
        <div className="space-y-1">
          <p className="font-medium">{t("loadFailed")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{page.error.message}</p>
        </div>
        <Button variant="outline" onClick={() => page.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  return <Body key={page.data.contentUpdatedAt} page={page.data} />;
}

function Body({ page }: { page: LegalPage }) {
  const t = useTranslations("legal");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const canWrite = can("SITE_WRITE");
  const save = useSaveLegalPage();

  const [draft, setDraft] = useState<LegalPageInput>(() => toInput(page));
  const [open, setOpen] = useState<Set<number>>(() => new Set());

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toInput(page)), [draft, page]);
  const problems = useMemo(() => {
    const list: string[] = [];
    if (!filled(draft.title) || !filled(draft.headline)) list.push(t("problem.head"));
    const missing = draft.sections.flatMap((section, index) => (filled(section.title) && filled(section.body) ? [] : [index + 1]));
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

  const setHead = (field: "title" | "headline" | "lead", locale: keyof Localized, value: string) => setDraft((current) => ({ ...current, [field]: { ...current[field], [locale]: value } }));
  const setSection = (index: number, field: "title" | "body", locale: keyof Localized, value: string) =>
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section, i) => (i === index ? { ...section, [field]: { ...section[field], [locale]: value } } : section)),
    }));
  const move = (index: number, step: -1 | 1) =>
    setDraft((current) => {
      const sections = [...current.sections];
      [sections[index], sections[index + step]] = [sections[index + step], sections[index]];
      return { ...current, sections };
    });
  const moveOpen = (index: number, step: -1 | 1) =>
    setOpen((current) => {
      const next = new Set<number>();
      for (const value of current) next.add(value === index ? index + step : value === index + step ? index : value);
      return next;
    });
  const remove = async (index: number) => {
    const name = draft.sections[index].title.ar || t("untitled");
    const ok = await confirm({ title: t("removeTitle"), description: t("removeHint", { name }), confirmLabel: t("remove"), destructive: true });
    if (!ok) return;
    setDraft((current) => ({ ...current, sections: current.sections.filter((_, i) => i !== index) }));
    setOpen((current) => new Set([...current].filter((value) => value !== index).map((value) => (value > index ? value - 1 : value))));
  };
  const add = () => {
    setDraft((current) => ({ ...current, sections: [...current.sections, { title: { ...EMPTY }, body: { ...EMPTY } }] }));
    setOpen((current) => new Set(current).add(draft.sections.length));
  };
  const toggle = (index: number, next: boolean) =>
    setOpen((current) => {
      const copy = new Set(current);
      if (next) copy.add(index);
      else copy.delete(index);
      return copy;
    });

  const siteUrl = LANDING_URL ? `${LANDING_URL}/ar/${LEGAL_SITE_PATHS[page.key]}` : null;

  return (
    <div className="space-y-6 pb-24">
      <PageHeader
        title={page.title.ar}
        subtitle={t("updated", {
          date: format.dateTime(new Date(page.contentUpdatedAt), { dateStyle: "long", timeStyle: "short" }),
          by: page.updatedBy?.name ?? t("byCode"),
        })}
        actions={
          siteUrl && (
            <Button variant="outline" nativeButton={false} render={<a href={siteUrl} target="_blank" rel="noopener noreferrer" />}>
              <IconExternalLink data-icon="inline-start" />
              {t("viewOnSite")}
            </Button>
          )
        }
      />

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold">{t("head.title")}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("head.hint")}</p>
        </div>
        <Pair label={t("head.name")} value={draft.title} max={LEGAL_LIMITS.title} disabled={!canWrite} onChange={(locale, value) => setHead("title", locale, value)} />
        <Pair label={t("head.headline")} value={draft.headline} max={LEGAL_LIMITS.title} disabled={!canWrite} onChange={(locale, value) => setHead("headline", locale, value)} />
        <Pair label={t("head.lead")} value={draft.lead} max={LEGAL_LIMITS.lead} multiline rows={3} disabled={!canWrite} onChange={(locale, value) => setHead("lead", locale, value)} />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{t("sections.title", { count: draft.sections.length })}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t("sections.format")}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(new Set(draft.sections.map((_, index) => index)))}>
              {t("expandAll")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(new Set())}>
              {t("collapseAll")}
            </Button>
          </div>
        </div>

        <ol className="space-y-3">
          {draft.sections.map((section, index) => {
            const complete = filled(section.title) && filled(section.body);
            return (
              <li key={index}>
                <Collapsible open={open.has(index)} onOpenChange={(next) => toggle(index, next)} className={cn("rounded-2xl border bg-card", !complete && "border-destructive/50")}>
                  <div className="flex items-center gap-3 p-3 ps-4">
                    <span className="inline-grid min-w-8 place-items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                    <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{section.title.ar || t("untitled")}</span>
                        <span className="block truncate text-xs text-muted-foreground" dir="ltr">
                          {section.title.en || "—"}
                        </span>
                      </span>
                      {!complete && <IconAlertCircle className="size-4 shrink-0 text-destructive" aria-label={t("incomplete")} />}
                      <IconChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open.has(index) && "rotate-180")} />
                    </CollapsibleTrigger>
                    {canWrite && (
                      <div className="flex shrink-0 items-center">
                        <Button variant="ghost" size="icon" aria-label={t("moveUp")} disabled={index === 0} onClick={() => (move(index, -1), moveOpen(index, -1))}>
                          <IconArrowUp />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={t("moveDown")} disabled={index === draft.sections.length - 1} onClick={() => (move(index, 1), moveOpen(index, 1))}>
                          <IconArrowDown />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={t("remove")} className="text-destructive hover:text-destructive" onClick={() => remove(index)}>
                          <IconTrash />
                        </Button>
                      </div>
                    )}
                  </div>
                  <CollapsibleContent className="space-y-4 border-t p-4">
                    <Pair label={t("section.title")} value={section.title} max={LEGAL_LIMITS.title} disabled={!canWrite} onChange={(locale, value) => setSection(index, "title", locale, value)} />
                    <Pair label={t("section.body")} value={section.body} max={LEGAL_LIMITS.body} multiline rows={10} counter disabled={!canWrite} onChange={(locale, value) => setSection(index, "body", locale, value)} />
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
              <Alert variant="destructive" className="border-0 p-0">
                <AlertDescription>{save.error.message}</AlertDescription>
              </Alert>
            ) : problems.length ? (
              <p className="text-destructive">{problems.join(" · ")}</p>
            ) : (
              <p className="text-muted-foreground">{dirty ? t("unsaved") : t("saved")}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!dirty || save.isPending} onClick={() => setDraft(toInput(page))}>
              {t("discard")}
            </Button>
            <Button disabled={!dirty || problems.length > 0 || save.isPending} onClick={() => save.mutate(draft)}>
              {save.isPending && <Spinner />}
              {t("save")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Pair({
  label,
  value,
  max,
  multiline,
  rows,
  counter,
  disabled,
  onChange,
}: {
  label: string;
  value: Localized;
  max: number;
  multiline?: boolean;
  rows?: number;
  counter?: boolean;
  disabled?: boolean;
  onChange: (locale: keyof Localized, value: string) => void;
}) {
  const t = useTranslations("legal");
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div className="grid gap-3 lg:grid-cols-2">
        {(["ar", "en"] as const).map((locale) => {
          const props = {
            dir: locale === "ar" ? "rtl" : "ltr",
            value: value[locale],
            maxLength: max,
            disabled,
            placeholder: t(`locale.${locale}`),
            "aria-label": `${label} — ${t(`locale.${locale}`)}`,
            "aria-invalid": !value[locale].trim() || undefined,
          } as const;
          return (
            <div key={locale} className="space-y-1">
              {multiline ? (
                <Textarea {...props} rows={rows} className="leading-7" onChange={(event) => onChange(locale, event.target.value)} />
              ) : (
                <Input {...props} onChange={(event) => onChange(locale, event.target.value)} />
              )}
              <p className="flex justify-between text-xs text-muted-foreground">
                <span>{t(`locale.${locale}`)}</span>
                {counter && (
                  <span className="tabular-nums">
                    {value[locale].length} / {max}
                  </span>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </Field>
  );
}
