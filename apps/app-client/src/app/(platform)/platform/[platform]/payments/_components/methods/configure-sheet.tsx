"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
  IconKey,
  IconPlugConnected,
  IconTrash,
} from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Separator } from "@academyos/frontend-shared/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { PaymentInstallation, PaymentProvider, ProviderField } from "@/lib/types/commerce";

import { usePaymentActions } from "../../_hooks/use-payment-methods";
import { ProviderMark } from "../provider-mark";
import { InstallationStatus } from "./installation-status";

type Row = { provider: PaymentProvider; installation: PaymentInstallation };

export function ConfigureSheet({
  row,
  secretsReady,
  onClose,
}: {
  row: Row | null;
  secretsReady: boolean;
  onClose: () => void;
}) {
  const locale = useLocale();

  return (
    <Sheet open={Boolean(row)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full gap-0 overflow-y-auto sm:max-w-lg!">
        {row && <ConfigureForm row={row} secretsReady={secretsReady} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function ConfigureForm({ row, secretsReady, onClose }: { row: Row; secretsReady: boolean; onClose: () => void }) {
  const t = useTranslations("payments.methods");
  const date = useDateFormat();
  const { provider, installation } = row;
  const gateway = provider.kind === "GATEWAY";
  const { configure, test, uninstall } = usePaymentActions();

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(installation.values.map(({ key, value }) => [key, value])),
  );
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [label, setLabel] = useState(installation.label ?? "");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [saved, setSaved] = useState(false);

  const hints = Object.fromEntries(installation.secrets.map(({ key, hint }) => [key, hint]));
  const needsVault = !secretsReady && provider.fields.some((field) => field.type === "secret");

  const save = () => {
    setSaved(false);
    configure.mutate(
      {
        installation: installation._id,
        label: provider.singleton ? undefined : label.trim() || null,
        values: provider.fields.map((field) => ({
          key: field.key,
          value: field.type === "secret" ? (secrets[field.key] ?? "") : (values[field.key] ?? ""),
        })),
      },
      {
        onSuccess: () => {
          setSecrets({});
          setSaved(true);
        },
      },
    );
  };

  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3">
          <ProviderMark color={provider.brandColor} mark={provider.brandMark} logo={provider.logo} size="lg" />
          <div className="min-w-0 space-y-1.5">
            <SheetTitle className="text-lg">{provider.name}</SheetTitle>
            <InstallationStatus installation={installation} kind={provider.kind} />
          </div>
        </div>
        <SheetDescription>{provider.description}</SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-6 p-5">
        {needsVault && (
          <Alert variant="warning">
            <IconAlertTriangle />
            <AlertTitle>{t("vaultTitle")}</AlertTitle>
            <AlertDescription>{t("vaultHint")}</AlertDescription>
          </Alert>
        )}

        {gateway && provider.setupSteps.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">{t("setupTitle")}</h3>
            <ol className="space-y-2.5">
              {provider.setupSteps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[0.6875rem] font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
            <div className="space-y-2">
              {installation.webhookUrl && <LinkRow label={t("webhookUrl")} value={installation.webhookUrl} />}
              {installation.returnUrl && <LinkRow label={t("returnUrl")} value={installation.returnUrl} />}
            </div>
          </section>
        )}

        <form
          id="payment-config"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          {!provider.singleton && (
            <Field>
              <FieldLabel htmlFor="installation-label">{t("labelField")}</FieldLabel>
              <Input
                id="installation-label"
                value={label}
                maxLength={60}
                placeholder={t("labelPlaceholder")}
                onChange={(event) => setLabel(event.target.value)}
              />
              <FieldDescription>{t("labelHint")}</FieldDescription>
            </Field>
          )}

          {provider.fields.map((field) => (
            <ConfigField
              key={field.key}
              field={field}
              value={field.type === "secret" ? (secrets[field.key] ?? "") : (values[field.key] ?? "")}
              hint={hints[field.key]}
              onChange={(value) =>
                field.type === "secret"
                  ? setSecrets((current) => ({ ...current, [field.key]: value }))
                  : setValues((current) => ({ ...current, [field.key]: value }))
              }
            />
          ))}

          {gateway && <p className="text-xs text-muted-foreground">{t("saveResetsTest")}</p>}
          {configure.error && <p className="text-sm text-destructive">{configure.error.message}</p>}
          {saved && !configure.isPending && <p className="text-sm text-success">{t("saved")}</p>}
        </form>

        {gateway && (
          <>
            <Separator />
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold">{t("testTitle")}</h3>
                  <p className="text-xs text-muted-foreground">
                    {installation.lastTestedAt ? t("lastTested", { date: date.long(installation.lastTestedAt) }) : t("neverTested")}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!installation.configured || test.isPending}
                  onClick={() => test.mutate(installation._id)}
                >
                  {test.isPending ? <Spinner data-icon="inline-start" /> : <IconPlugConnected data-icon="inline-start" />}
                  {t("testAction")}
                </Button>
              </div>

              {installation.lastTestOk === true && (
                <Alert variant="success">
                  <IconCircleCheck />
                  <AlertTitle>{t("testOk")}</AlertTitle>
                  <AlertDescription className="text-success/80">{t("testOkHint")}</AlertDescription>
                </Alert>
              )}
              {installation.lastTestOk === false && (
                <Alert variant="destructive">
                  <IconCircleX />
                  <AlertTitle>{t("testFailed")}</AlertTitle>
                  <AlertDescription className="text-destructive/80" dir="auto">
                    {installation.lastTestError}
                  </AlertDescription>
                </Alert>
              )}
              {installation.lastWebhookAt && (
                <p className="text-xs text-muted-foreground">{t("lastWebhook", { date: date.long(installation.lastWebhookAt) })}</p>
              )}
            </section>
          </>
        )}
      </div>

      <SheetFooter className="flex-row items-center justify-between gap-2 border-t p-4">
        {confirmRemove ? (
          <div className="flex items-center gap-2">
            <Button
              variant="destructive"
              size="sm"
              disabled={uninstall.isPending}
              onClick={() => uninstall.mutate(installation._id, { onSuccess: onClose })}
            >
              {uninstall.isPending ? <Spinner data-icon="inline-start" /> : <IconTrash data-icon="inline-start" />}
              {t("removeConfirm")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
              {t("cancel")}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirmRemove(true)}>
            <IconTrash data-icon="inline-start" />
            {t("remove")}
          </Button>
        )}

        <Button type="submit" form="payment-config" disabled={configure.isPending || needsVault}>
          {configure.isPending && <Spinner data-icon="inline-start" />}
          {t("save")}
        </Button>
      </SheetFooter>
    </>
  );
}

export function ConfigField({
  field,
  value,
  hint,
  onChange,
}: {
  field: ProviderField;
  value: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("payments.methods");
  const id = `field-${field.key}`;
  const dir = field.ltr ? "ltr" : undefined;

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {field.type === "secret" && <IconKey className="size-3.5 text-muted-foreground" />}
        {field.label}
        {!field.required && <span className="text-xs font-normal text-muted-foreground">{t("optional")}</span>}
        {field.public && <span className="text-xs font-normal text-primary">{t("publicField")}</span>}
      </FieldLabel>

      {field.type === "select" ? (
        <NativeSelect id={id} value={value} required={field.required} onChange={(event) => onChange(event.target.value)}>
          <option value="" disabled>
            {t("choose")}
          </option>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      ) : field.type === "textarea" ? (
        <Textarea id={id} value={value} rows={3} placeholder={field.placeholder ?? undefined} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input
          id={id}
          dir={dir}
          type={field.type === "secret" ? "password" : "text"}
          autoComplete={field.type === "secret" ? "new-password" : "off"}
          value={value}
          required={field.required && !(field.type === "secret" && hint)}
          placeholder={field.type === "secret" && hint ? hint : (field.placeholder ?? undefined)}
          className={field.ltr ? "font-mono text-sm" : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}

      {field.type === "secret" && hint && <FieldDescription>{t("secretSaved")}</FieldDescription>}
      {field.help && <FieldDescription>{field.help}</FieldDescription>}
    </Field>
  );
}

export function LinkRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center gap-1 rounded-lg border bg-muted/40 py-1 ps-3 pe-1">
        <code dir="ltr" className="min-w-0 flex-1 truncate text-xs">
          {value}
        </code>
        <CopyButton value={value} />
      </div>
    </div>
  );
}
