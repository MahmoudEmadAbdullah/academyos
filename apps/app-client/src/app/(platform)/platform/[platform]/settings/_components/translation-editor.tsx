"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  IconAlertCircle as AlertCircle,
  IconCheck as Check,
  IconChevronRight as ChevronRight,
  IconDeviceFloppy as Save,
  IconSparkles as Sparkles,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@academyos/frontend-shared/components/ui/card";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { ApiError } from "@/lib/apis/graphql-client";
import { platformHref } from "@/lib/utils/platform-path";

import {
  completion,
  useDraftTranslations,
  useSaveTranslations,
  useTranslationItem,
  type TranslationEntry,
  type TranslationField,
  type TranslationFieldState,
  type TranslationKind,
} from "../_hooks/use-translations";
import { useTranslationTarget } from "./translation-target";
import { StateBadges } from "./translations-view";

const STATE_VARIANT: Record<TranslationFieldState, "muted" | "warning" | "default" | "success"> = {
  MISSING: "muted",
  OUTDATED: "warning",
  DRAFT: "default",
  DONE: "success",
  THEME: "success",
};

const FIELD_KEYS: Record<string, string> = {
  title: "title",
  description: "description",
  body: "body",
  headline: "headline",
  lead: "lead",
  "seo.title": "seoTitle",
  "seo.description": "seoDescription",
  excerpt: "excerpt",
  name: "name",
  specialty: "specialty",
  bio: "bio",
  subjects: "subjects",
  shortName: "shortName",
  paragraph: "block.paragraph",
  heading: "block.heading",
  list: "block.list",
  quote: "block.quote",
  callout: "block.callout",
  image: "block.image",
  video: "block.video",
  cta: "block.cta",
  faq: "block.faq",
  course: "block.course",
};

const keyOf = (entry: TranslationEntry, field: TranslationField) => `${entry.key}|${field.path}`;

export function TranslationEditor({ kind, id }: { kind: TranslationKind; id: string }) {
  const t = useTranslations("translations");
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_LANGUAGES_WRITE");
  const { target, languages } = useTranslationTarget();
  const locale = target?.locale ?? null;

  const item = useTranslationItem(locale, kind, id);
  const save = useSaveTranslations();
  const draft = useDraftTranslations();
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const data = item.data;
  const changed = useMemo(() => {
    if (!data) return [];
    return data.entries.flatMap((entry) =>
      entry.fields
        .filter((field) => {
          const value = edits[keyOf(entry, field)];
          return value !== undefined && value !== (field.translation ?? "");
        })
        .map((field) => ({ key: entry.key, path: field.path, value: edits[keyOf(entry, field)] })),
    );
  }, [data, edits]);

  if (languages.isPending || item.isPending) return <Spinner className="mx-auto my-16 size-6 text-muted-foreground" />;
  if (!locale || item.error || !data) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertDescription>{item.error instanceof ApiError ? item.error.message : t("loadError")}</AlertDescription>
      </Alert>
    );
  }

  const failure = save.error ?? draft.error;
  const sourceDir = data.from === "ar" ? "rtl" : "ltr";
  const targetDir = data.to === "ar" ? "rtl" : "ltr";

  const onSave = async () => {
    setNotice(null);
    try {
      await save.mutateAsync({ locale: data.to, kind, id, values: changed });
      setEdits({});
      setNotice(t("saved"));
    } catch {
    }
  };

  const onDraft = async () => {
    setNotice(null);
    try {
      await draft.mutateAsync({ locale: data.to, kind, id });
      setNotice(t("aiDone"));
    } catch {
    }
  };

  const labelOf = (entry: TranslationEntry) =>
    entry.type === "section" || entry.type === "blog_category" || !t.has(`entry.${entry.type}`)
      ? entry.label
      : t(`entry.${entry.type}`);
  const fieldLabel = (field: TranslationField) => (FIELD_KEYS[field.label] ? t(`field.${FIELD_KEYS[field.label]}`) : field.label);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <Link
            href={platformHref(subdomain, "/settings/translations")}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronRight className="size-4 ltr:rotate-180" />
            {t("back")}
          </Link>
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl" dir="auto">
            {data.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>
              {t("counts", { done: data.done, total: data.total })} · {completion(data)}%
            </span>
            <StateBadges counts={data} />
          </div>
        </div>

        {editable && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={onDraft}
              disabled={draft.isPending || save.isPending || data.missing + data.outdated + data.draft === 0}
              title={t("aiHint")}
            >
              {draft.isPending ? <Spinner className="size-3.5" /> : <Sparkles className="size-4" />}
              {t("aiDraft")}
            </Button>
            <Button onClick={onSave} disabled={!changed.length || save.isPending || draft.isPending}>
              {save.isPending ? <Spinner className="size-3.5" /> : <Save className="size-4" />}
              {t("save")}
            </Button>
          </div>
        )}
      </div>

      {editable && <p className="text-xs text-muted-foreground">{t("aiHint")}</p>}

      {failure && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{failure instanceof ApiError ? failure.message : t("saveError")}</AlertDescription>
        </Alert>
      )}
      {notice && !failure && (
        <Alert>
          <Check />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      {changed.length > 0 && <p className="text-sm font-medium text-warning">{t("unsavedCount", { count: changed.length })}</p>}

      {data.entries.map((entry) => (
        <Card key={entry.key}>
          <CardHeader>
            <CardTitle className="text-base">{labelOf(entry)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {entry.fields.map((field) => {
              const key = keyOf(entry, field);
              const value = edits[key] ?? field.translation ?? "";
              const Control = field.multiline ? Textarea : Input;
              return (
                <div key={key} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium" dir="auto">
                      {fieldLabel(field)}
                    </span>
                    <Badge variant={STATE_VARIANT[field.state]} size="sm">
                      {t(`state.${field.state}`)}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div
                      dir={sourceDir}
                      lang={data.from}
                      aria-label={t("source")}
                      className="max-h-60 overflow-auto whitespace-pre-line rounded-lg border bg-muted/40 px-3 py-2 text-sm leading-relaxed"
                    >
                      {field.value}
                    </div>
                    <Control
                      dir={targetDir}
                      lang={data.to}
                      aria-label={`${fieldLabel(field)} — ${t("target")}`}
                      placeholder={t("placeholder")}
                      value={value}
                      readOnly={!editable}
                      rows={field.multiline ? Math.min(10, Math.max(3, field.value.split("\n").length + 1)) : undefined}
                      onChange={(event: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
                        setEdits((current) => ({ ...current, [key]: event.target.value }))
                      }
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}

      {!editable && <p className="text-xs text-muted-foreground">{t("readOnly")}</p>}
    </>
  );
}
