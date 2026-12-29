"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertCircle, IconPlus, IconTrash } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type Localized, type Plan, type PlanUpdate, usePlanActions } from "../_hooks/use-plans";

const MAX_FEATURES = 20;
const PERIODS = ["monthly", "quarterly", "yearly"] as const;

type Draft = {
  name: Localized;
  description: Localized;
  prices: Record<(typeof PERIODS)[number], string>;
  features: Localized[];
  values: Record<string, boolean | number>;
};

const toDraft = (plan: Plan): Draft => ({
  name: { ...plan.name },
  description: { ...plan.description },
  prices: {
    monthly: plan.prices ? String(plan.prices.monthly / 100) : "",
    quarterly: plan.prices ? String(plan.prices.quarterly / 100) : "",
    yearly: plan.prices ? String(plan.prices.yearly / 100) : "",
  },
  features: plan.features.map((line) => ({ ...line })),
  values: Object.fromEntries(plan.entitlements.map((item) => [item.key, item.kind === "FEATURE" ? Boolean(item.enabled) : (item.limit ?? 0)])),
});

export function PlanEditor({ plan, groups, onClose }: { plan: Plan | null; groups: { key: string; label: Localized }[]; onClose: () => void }) {
  const side = useLocale().startsWith("ar") ? "left" : "right";
  return (
    <Sheet open={Boolean(plan)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={side} className="gap-0 data-[side=left]:w-full data-[side=left]:sm:max-w-2xl data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        {plan && <Body key={plan.key} plan={plan} groups={groups} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function Body({ plan, groups, onClose }: { plan: Plan; groups: { key: string; label: Localized }[]; onClose: () => void }) {
  const t = useTranslations("plans.editor");
  const labels = useTranslations("plans");
  const common = useTranslations("common");
  const arabic = useLocale().startsWith("ar");
  const pick = (text: Localized) => (arabic ? text.ar || text.en : text.en || text.ar);
  const { update } = usePlanActions();

  const [draft, setDraft] = useState<Draft>(() => toDraft(plan));
  const [problem, setProblem] = useState<string | null>(null);
  const patch = (next: Partial<Draft>) => setDraft((current) => ({ ...current, ...next }));

  const known = new Set(groups.map((group) => group.key));
  const sections = [...groups, ...[...new Set(plan.entitlements.map((item) => item.group))].filter((key) => !known.has(key)).map((key) => ({ key, label: { ar: key, en: key } }))]
    .map((group) => ({ ...group, items: plan.entitlements.filter((item) => item.group === group.key) }))
    .filter((group) => group.items.length > 0);

  const save = () => {
    const input: PlanUpdate = { key: plan.key };
    const same = (a: Localized, b: Localized) => a.ar === b.ar && a.en === b.en;

    const name = { ar: draft.name.ar.trim(), en: draft.name.en.trim() };
    if (!name.ar || !name.en) return setProblem(t("needName"));
    if (!same(name, plan.name)) input.name = name;

    const description = { ar: draft.description.ar.trim(), en: draft.description.en.trim() };
    if (!same(description, plan.description)) input.description = description;

    if (plan.prices) {
      const parsed = PERIODS.map((period) => toMinor(draft.prices[period]));
      if (parsed.some((price) => price === null)) return setProblem(t("needPrices"));
      const prices = { monthly: parsed[0]!, quarterly: parsed[1]!, yearly: parsed[2]! };
      if (PERIODS.some((period) => prices[period] !== plan.prices![period])) input.prices = prices;
    }

    const features = draft.features.map((line) => ({ ar: line.ar.trim(), en: line.en.trim() }));
    if (features.some((line) => !line.ar || !line.en)) return setProblem(t("needFeature"));
    if (features.length !== plan.features.length || features.some((line, index) => !same(line, plan.features[index]))) input.features = features;

    const entitlements: NonNullable<PlanUpdate["entitlements"]> = [];
    for (const item of plan.entitlements) {
      const value = draft.values[item.key];
      if (item.kind === "FEATURE") {
        if (value !== Boolean(item.enabled)) entitlements.push({ key: item.key, enabled: Boolean(value) });
      } else if (value !== (item.limit ?? 0)) {
        const limit = Number(value);
        if (!Number.isInteger(limit) || limit < -1) return setProblem(t("needLimit"));
        entitlements.push({ key: item.key, limit });
      }
    }
    if (entitlements.length) input.entitlements = entitlements;

    setProblem(null);
    if (Object.keys(input).length === 1) return onClose();
    update.mutate(input, { onSuccess: onClose });
  };

  const failure = problem ?? update.error?.message ?? null;
  const pair = (value: Localized, onChange: (next: Localized) => void, options: { id: string; multiline?: boolean; max: number }) =>
    (["ar", "en"] as const).map((lang) => {
      const props = {
        id: `${options.id}-${lang}`,
        value: value[lang],
        maxLength: options.max,
        dir: lang === "ar" ? "rtl" : "ltr",
        "aria-label": t(`lang.${lang}`),
        placeholder: t(`lang.${lang}`),
        onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, [lang]: event.target.value }),
      } as const;
      return options.multiline ? <Textarea key={lang} rows={2} {...props} /> : <Input key={lang} {...props} />;
    });

  return (
    <>
      <SheetHeader className="border-b p-5">
        <SheetTitle className="text-lg font-semibold">{t("title", { name: pick(plan.name) })}</SheetTitle>
        <SheetDescription>
          <LtrText className="font-mono">{plan.key}</LtrText>
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-7 overflow-y-auto p-5">
        <p className="rounded-2xl border bg-muted/40 p-3 text-sm text-muted-foreground">{t("note")}</p>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("name")}</h3>
          <div className="grid gap-2 sm:grid-cols-2">{pair(draft.name, (name) => patch({ name }), { id: "plan-name", max: 80 })}</div>
          <h3 className="pt-1 text-sm font-semibold">{t("description")}</h3>
          <div className="grid gap-2 sm:grid-cols-2">{pair(draft.description, (description) => patch({ description }), { id: "plan-description", multiline: true, max: 400 })}</div>
        </section>

        {plan.prices && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">{t("prices")}</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {PERIODS.map((period) => (
                <label key={period} className="space-y-1 text-xs text-muted-foreground">
                  <span className="block">{labels(`period.${period}`)}</span>
                  <Input
                    inputMode="decimal"
                    dir="ltr"
                    value={draft.prices[period]}
                    onChange={(event) => patch({ prices: { ...draft.prices, [period]: event.target.value } })}
                    className="text-sm text-foreground"
                  />
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t("pricesHint")}</p>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">{t("features")}</h3>
            <Button
              size="sm"
              variant="outline"
              disabled={draft.features.length >= MAX_FEATURES}
              onClick={() => patch({ features: [...draft.features, { ar: "", en: "" }] })}
            >
              <IconPlus data-icon="inline-start" />
              {t("addFeature")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t("featuresHint")}</p>
          {draft.features.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground">{t("noFeatures")}</p>
          ) : (
            <ul className="space-y-2">
              {draft.features.map((line, index) => (
                <li key={index} className="flex items-start gap-2">
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    {pair(line, (next) => patch({ features: draft.features.map((item, at) => (at === index ? next : item)) }), { id: `plan-feature-${index}`, max: 400 })}
                  </div>
                  <button
                    type="button"
                    aria-label={t("removeFeature", { index: index + 1 })}
                    onClick={() => patch({ features: draft.features.filter((_, at) => at !== index) })}
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <IconTrash className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">{t("entitlements")}</h3>
          {sections.map((group) => (
            <div key={group.key} className="rounded-2xl border">
              <p className="border-b bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground">{pick(group.label)}</p>
              <ul className="divide-y">
                {group.items.map((item) => {
                  const value = draft.values[item.key];
                  const set = (next: boolean | number) => patch({ values: { ...draft.values, [item.key]: next } });
                  return (
                    <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <label htmlFor={`ent-${item.key}`} className="min-w-0 flex-1">
                        {pick(item.label)}
                        <span className="ms-2 text-xs text-muted-foreground">{labels(`kindOf.${item.kind}`)}</span>
                      </label>
                      {item.kind === "FEATURE" ? (
                        <Switch id={`ent-${item.key}`} checked={Boolean(value)} onCheckedChange={(checked) => set(Boolean(checked))} />
                      ) : (
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Checkbox checked={value === -1} onCheckedChange={(checked) => set(checked ? -1 : 0)} />
                            {labels("unlimited")}
                          </label>
                          <Input
                            id={`ent-${item.key}`}
                            inputMode="numeric"
                            dir="ltr"
                            disabled={value === -1}
                            value={value === -1 ? "" : String(value)}
                            onChange={(event) => {
                              const digits = event.target.value.replace(/[^\d]/g, "");
                              set(digits ? Number(digits) : 0);
                            }}
                            className="h-9 w-28 text-sm"
                          />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>

        {failure && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
      </div>

      <SheetFooter className="flex-row justify-end gap-2 border-t p-5">
        <Button variant="outline" onClick={onClose} disabled={update.isPending}>
          {common("cancel")}
        </Button>
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending && <Spinner />}
          {t("save")}
        </Button>
      </SheetFooter>
    </>
  );
}
