"use client";

import { IconSparkles } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";

import SET_PAPER_AI_READING from "../_graphql/mutations/set-paper-ai-reading";
import { type Exam, PAPER_SCRIPTS, type PaperAnswerScript } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import type { PaperProgress } from "../_hooks/use-paper";

export function PaperAiCard({ exam, ai }: { exam: Exam; ai: PaperProgress["ai"] }) {
  const t = useTranslations("exams.paper.ai");
  const format = useFormatter();
  const { can } = usePlatform();
  const save = useExamAction(SET_PAPER_AI_READING);
  const editable = can("PLATFORM_EXAMS_GRADE");

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        <IconSparkles className="size-6 text-icon" aria-hidden="true" />
        {t("title")}
      </h3>
      {!ai.configured ? (
        <p className="mt-1 text-sm text-muted-foreground">{t("notConfigured")}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">{t("toggleHint")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={exam.paperAiReading}
                disabled={!editable || save.isPending}
                onCheckedChange={(value) => save.mutate({ input: { exam: exam._id, aiReading: value } })}
              />
              {t("toggle")}
            </label>
            <NativeSelect
              className="w-auto"
              aria-label={t("script")}
              value={exam.paperAnswerScript}
              disabled={!editable || save.isPending}
              onChange={(event) => save.mutate({ input: { exam: exam._id, answerScript: event.target.value as PaperAnswerScript } })}
            >
              {PAPER_SCRIPTS.map((script) => (
                <option key={script} value={script}>{t(`scripts.${script}`)}</option>
              ))}
            </NativeSelect>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {ai.checked
              ? t("agreement", { agreed: ai.agreed, checked: ai.checked, percent: format.number(ai.agreed / ai.checked, { style: "percent" }) })
              : ai.suggested
                ? t("noChecks", { count: ai.suggested })
                : t("noSuggestions")}
          </p>
        </>
      )}
      {save.error && <p role="alert" className="mt-2 text-sm text-destructive">{save.error.message}</p>}
    </section>
  );
}
