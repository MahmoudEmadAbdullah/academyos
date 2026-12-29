"use client";

import { useState, useSyncExternalStore } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertCircle, IconPlus } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { REGISTER_ROUTE } from "@/lib/constants/auth.constant";
import { REFERRAL_PARAM } from "@/lib/utils/referral";

import { AFFILIATE_CODE_PATTERN, AFFILIATE_LIMITS, type AffiliateCode, useAffiliateActions } from "../_hooks/use-affiliate";

const useOrigin = () =>
  useSyncExternalStore(
    () => () => undefined,
    () => window.location.origin,
    () => "",
  );

const normalize = (raw: string) => raw.trim().replace(/[\s\-_]/g, "").toUpperCase();

export function CodesSection({ codes, writable }: { codes: AffiliateCode[]; writable: boolean }) {
  const t = useTranslations("affiliate");
  const format = useFormatter();
  const origin = useOrigin();
  const { setCodeActive } = useAffiliateActions();
  const [adding, setAdding] = useState(false);

  const linkOf = (code: string) => `${origin}${REGISTER_ROUTE}?${REFERRAL_PARAM}=${code}`;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("codes.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("codes.hint")}</p>
        </div>
        <Button variant="outline" disabled={!writable || codes.length >= AFFILIATE_LIMITS.codes} onClick={() => setAdding(true)}>
          <IconPlus data-icon="inline-start" />
          {t("codes.add")}
        </Button>
      </div>

      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {codes.map((code) => (
          <li key={code._id} className={cn("min-w-0 space-y-3 rounded-2xl border bg-card p-4", !code.active && "opacity-70")}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <LtrText className="font-mono text-base font-semibold tracking-wide">{code.code}</LtrText>
                  {code.label && <Badge variant="muted">{code.label}</Badge>}
                  {!code.active && <Badge variant="muted">{t("codes.inactive")}</Badge>}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                {t("codes.active")}
                <Switch
                  checked={code.active}
                  disabled={!writable || setCodeActive.isPending}
                  onCheckedChange={(active) => setCodeActive.mutate({ id: code._id, active: Boolean(active) })}
                />
              </label>
            </div>

            {origin && (
              <div className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2">
                <LtrText className="min-w-0 flex-1 truncate text-sm">{linkOf(code.code)}</LtrText>
                <CopyButton value={linkOf(code.code)} />
              </div>
            )}

            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {(["clicks", "signups", "converted"] as const).map((key) => (
                <div key={key} className="flex items-baseline gap-1.5">
                  <dt className="text-muted-foreground">{t(`codes.${key}`)}</dt>
                  <dd className="font-semibold">{format.number(code[key])}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {setCodeActive.error && <p className="text-sm text-destructive">{setCodeActive.error.message}</p>}

      <CodeDialog open={adding} onClose={() => setAdding(false)} />
    </section>
  );
}

function CodeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("affiliate");
  const { createCode } = useAffiliateActions();
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");

  const value = normalize(code);
  const valid = AFFILIATE_CODE_PATTERN.test(value);

  const close = () => {
    setCode("");
    setLabel("");
    createCode.reset();
    onClose();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    createCode.mutate({ code: value, label: label.trim() || null }, { onSuccess: close });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <form onSubmit={submit} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{t("codes.addTitle")}</DialogTitle>
            <DialogDescription>{t("codes.addHint")}</DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="affiliate-code">{t("codes.code")}</FieldLabel>
              <Input
                id="affiliate-code"
                dir="ltr"
                autoFocus
                autoComplete="off"
                maxLength={20}
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                aria-invalid={Boolean(code) && !valid}
                className="font-mono tracking-wide"
              />
              <FieldDescription>{t("codes.codeRule")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="affiliate-label">{t("codes.label")}</FieldLabel>
              <Input
                id="affiliate-label"
                maxLength={AFFILIATE_LIMITS.label}
                placeholder={t("codes.labelPlaceholder")}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
              />
            </Field>
          </FieldGroup>

          {createCode.error && (
            <Alert variant="destructive">
              <IconAlertCircle />
              <AlertDescription>{createCode.error.message}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!valid || createCode.isPending}>
              {createCode.isPending && <Spinner />}
              {t("codes.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
