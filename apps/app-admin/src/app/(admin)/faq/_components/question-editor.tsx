"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconAlertTriangle, IconArrowRight, IconDeviceFloppy, IconHelpCircle } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { type FaqCategory, type FaqItem, type Localized, newFaqKey, useFaq, useFaqActions } from "../_hooks/use-faq";

const LIST = "/faq/questions";
const MAX_QUESTION = 300;
const MAX_ANSWER = 2000;

export function QuestionEditor({ itemKey }: { itemKey: string | null }) {
  const t = useTranslations("faq");
  const faq = useFaq();

  if (faq.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  const target = itemKey ? (faq.data?.items.find((item) => item.key === itemKey) ?? null) : null;
  if (faq.isError || !faq.data || (itemKey && !target)) {
    return (
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconBadge icon={IconAlertTriangle} size="lg" />
          <p className="font-medium">{t(faq.isError ? "editor.errorTitle" : "editor.missingTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{faq.error?.message ?? t("editor.missingHint")}</p>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={LIST} />}>
            {t("editor.back")}
          </Button>
        </div>
      </section>
    );
  }

  return <Form key={target?.key ?? "new"} target={target} categories={faq.data.categories} items={faq.data.items} />;
}

function Form({ target, categories, items }: { target: FaqItem | null; categories: FaqCategory[]; items: FaqItem[] }) {
  const t = useTranslations("faq");
  const common = useTranslations("common");
  const router = useRouter();
  const { can } = useAdmin();
  const canWrite = can("BILLING_WRITE");
  const { saveItem } = useFaqActions();

  const nextOrder = (key: string) => Math.max(0, ...items.filter((item) => item.category === key).map((item) => item.order)) + 1;
  const [category, setCategory] = useState(target?.category ?? categories[0]?.key ?? "");
  const [question, setQuestion] = useState<Localized>(target?.question ?? { ar: "", en: "" });
  const [answer, setAnswer] = useState<Localized>(target?.answer ?? { ar: "", en: "" });
  const [order, setOrder] = useState(String(target?.order ?? nextOrder(category)));
  const [active, setActive] = useState(target?.active ?? true);

  const position = Number(order);
  const filled = [question.ar, question.en, answer.ar, answer.en].every((text) => text.trim());
  const valid = canWrite && Boolean(category) && filled && Number.isInteger(position);

  const submit = () => {
    if (!valid) return;
    saveItem.mutate(
      {
        key: target?.key ?? newFaqKey(question.en, items.map((item) => item.key)),
        category,
        question: { ar: question.ar.trim(), en: question.en.trim() },
        answer: { ar: answer.ar.trim(), en: answer.en.trim() },
        order: position,
        active,
        ...(target ? {} : { create: true }),
      },
      { onSuccess: () => router.push(LIST) },
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={LIST}
            aria-label={t("editor.back")}
            title={t("editor.back")}
            className="grid size-9 shrink-0 place-items-center rounded-lg border text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <IconArrowRight className="size-5 ltr:rotate-180" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight">
              <IconHelpCircle className="size-6 shrink-0 text-primary" aria-hidden="true" />
              {t(target ? "question.editTitle" : "question.createTitle")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("question.hint")}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" nativeButton={false} render={<Link href={LIST} />}>
            {common("cancel")}
          </Button>
          <Button onClick={submit} disabled={!valid || saveItem.isPending}>
            {saveItem.isPending ? <Spinner /> : <IconDeviceFloppy />}
            {t(target ? "form.save" : "question.create")}
          </Button>
        </div>
      </header>

      {saveItem.error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{saveItem.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <ContentCard locale="ar" question={question.ar} answer={answer.ar} disabled={!canWrite} autoFocus={!target} onQuestion={(ar) => setQuestion({ ...question, ar })} onAnswer={(ar) => setAnswer({ ...answer, ar })} />
        <ContentCard locale="en" question={question.en} answer={answer.en} disabled={!canWrite} onQuestion={(en) => setQuestion({ ...question, en })} onAnswer={(en) => setAnswer({ ...answer, en })} />
      </div>

      <section className="rounded-2xl border bg-card">
        <h2 className="border-b px-5 py-4 text-base font-semibold">{t("editor.settings")}</h2>
        <div className="grid gap-5 p-5 md:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="faq-item-category">{t("question.category")}</FieldLabel>
            <NativeSelect
              id="faq-item-category"
              value={category}
              disabled={!canWrite}
              onChange={(event) => {
                setCategory(event.target.value);
                if (!target) setOrder(String(nextOrder(event.target.value)));
              }}
            >
              {categories.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.title.ar} - {entry.title.en}
                </option>
              ))}
            </NativeSelect>
            <p className="text-xs text-muted-foreground">{t("editor.categoryHint")}</p>
          </Field>

          <Field>
            <FieldLabel htmlFor="faq-item-order">{t("form.order")}</FieldLabel>
            <Input id="faq-item-order" dir="ltr" inputMode="numeric" value={order} disabled={!canWrite} aria-invalid={!Number.isInteger(position)} onChange={(event) => setOrder(event.target.value)} />
            <p className="text-xs text-muted-foreground">{t("editor.orderHint")}</p>
          </Field>

          <Field>
            <FieldLabel htmlFor="faq-item-active">{t("col.state")}</FieldLabel>
            <label className="flex h-9 items-center justify-between gap-3 rounded-lg border px-3 text-sm">
              {t(active ? "state.active" : "state.inactive")}
              <Switch id="faq-item-active" checked={active} disabled={!canWrite} onCheckedChange={(checked) => setActive(Boolean(checked))} />
            </label>
            <p className="text-xs text-muted-foreground">{t("editor.activeHint")}</p>
          </Field>
        </div>
      </section>
    </div>
  );
}

function ContentCard({
  locale,
  question,
  answer,
  disabled,
  autoFocus,
  onQuestion,
  onAnswer,
}: {
  locale: "ar" | "en";
  question: string;
  answer: string;
  disabled: boolean;
  autoFocus?: boolean;
  onQuestion: (value: string) => void;
  onAnswer: (value: string) => void;
}) {
  const t = useTranslations("faq");
  const dir = locale === "ar" ? "rtl" : "ltr";
  const label = (key: "question" | "answer", count: number, max: number, id: string) => (
    <div className="flex items-center justify-between gap-3">
      <FieldLabel htmlFor={id}>
        {t(`question.${key}`)}
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      </FieldLabel>
      <span className="text-xs tabular-nums text-muted-foreground" dir="ltr">
        {count}/{max}
      </span>
    </div>
  );

  return (
    <section className="rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold text-primary" dir="ltr">
          {locale.toUpperCase()}
        </span>
        {t(`editor.content.${locale}`)}
      </h2>
      <div className="space-y-5 p-5">
        <Field>
          {label("question", question.length, MAX_QUESTION, `faq-question-${locale}`)}
          <Input id={`faq-question-${locale}`} dir={dir} required autoFocus={autoFocus} disabled={disabled} value={question} maxLength={MAX_QUESTION} onChange={(event) => onQuestion(event.target.value)} />
        </Field>
        <Field>
          {label("answer", answer.length, MAX_ANSWER, `faq-answer-${locale}`)}
          <Textarea id={`faq-answer-${locale}`} dir={dir} required rows={9} disabled={disabled} value={answer} maxLength={MAX_ANSWER} className="min-h-56" onChange={(event) => onAnswer(event.target.value)} />
        </Field>
      </div>
    </section>
  );
}
