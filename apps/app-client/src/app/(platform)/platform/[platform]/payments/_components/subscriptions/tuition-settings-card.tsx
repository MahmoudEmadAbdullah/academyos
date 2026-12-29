"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconLock } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { type SessionAccess, type TuitionSettings, useSaveTuitionSettings, useTuitionSettings } from "../../_hooks/use-subscriptions";
import { TUITION_ACCESS } from "@academyos/constants";

const POLICIES: SessionAccess[] = ["CLEAR", "MEMBER", "NONE"];

export function TuitionSettingsCard() {
  const t = useTranslations("subscriptions.settings");
  const settings = useTuitionSettings();
  if (settings.isPending) return <Skeleton className="h-40 rounded-2xl" />;
  if (!settings.data) return <p className="text-sm text-destructive">{settings.error?.message}</p>;
  return <SettingsForm key={JSON.stringify(settings.data)} current={settings.data} t={t} />;
}

function SettingsForm({ current, t }: { current: TuitionSettings; t: ReturnType<typeof useTranslations<"subscriptions.settings">> }) {
  const save = useSaveTuitionSettings();
  const [linkAccess, setLinkAccess] = useState(current.linkAccess);
  const [grace, setGrace] = useState(String(current.graceDays));
  const [policy, setPolicy] = useState<SessionAccess>(current.sessionAccess);
  const [error, setError] = useState<string | null>(null);
  const graceDays = Number(grace);
  const dirty = linkAccess !== current.linkAccess || graceDays !== current.graceDays || policy !== current.sessionAccess;

  const submit = () => {
    setError(null);
    if (!Number.isInteger(graceDays) || graceDays < 0 || graceDays > TUITION_ACCESS.maxGraceDays) return setError(t("errors.grace", { max: TUITION_ACCESS.maxGraceDays }));
    save.mutate({ linkAccess, graceDays, sessionAccess: policy }, { onError: (failure) => setError(failure.message) });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-primary/15 bg-card p-4">
      <div className="flex flex-wrap items-start gap-3">
        <IconLock className="mt-0.5 size-5 shrink-0 text-icon" aria-hidden="true" />
        <div className="min-w-0 flex-1 basis-60 space-y-1">
          <h2 className="font-semibold">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("hint")}</p>
        </div>
        <Switch checked={linkAccess} onCheckedChange={setLinkAccess} aria-label={t("title")} />
      </div>

      <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-[10rem_1fr]", !linkAccess && "opacity-60")}>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">{t("grace")}</span>
          <Input inputMode="numeric" value={grace} onChange={(event) => setGrace(event.target.value)} className="tabular-nums" />
          <span className="block text-xs text-muted-foreground">{t("graceHint")}</span>
        </label>
        <div className="space-y-1.5 text-sm">
          <span className="font-medium">{t("session")}</span>
          <div className="space-y-1.5" role="radiogroup" aria-label={t("session")}>
            {POLICIES.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={policy === value}
                onClick={() => setPolicy(value)}
                className={cn("block w-full rounded-xl border px-3 py-2 text-start transition-colors", policy === value ? "border-primary bg-primary/[0.05]" : "hover:bg-muted/40")}
              >
                <span className="block font-medium">{t(`policy.${value}`)}</span>
                <span className="block text-xs text-muted-foreground">{t(`policyHint.${value}`)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {dirty ? (
        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <p className="flex-1 basis-60 text-xs text-muted-foreground">{linkAccess !== current.linkAccess ? (linkAccess ? t("willLink") : t("willUnlink")) : t("willRecompute")}</p>
          <Button size="sm" onClick={submit} disabled={save.isPending}>
            {save.isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("save")}
          </Button>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </section>
  );
}
