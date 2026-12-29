"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { CHANNEL_KINDS, type ChannelKind, type SupportChannel, useSupportChannelActions } from "../_hooks/use-support";

const VALUE_MAX = 300;
const LABEL_MAX = 60;

const INPUT_OF: Record<ChannelKind, { type: string; dir?: "ltr"; hint: string }> = {
  phone: { type: "tel", dir: "ltr", hint: "phone" },
  whatsapp: { type: "tel", dir: "ltr", hint: "phone" },
  email: { type: "email", dir: "ltr", hint: "email" },
  address: { type: "text", hint: "address" },
  facebook: { type: "url", dir: "ltr", hint: "link" },
  instagram: { type: "url", dir: "ltr", hint: "link" },
  tiktok: { type: "url", dir: "ltr", hint: "link" },
  youtube: { type: "url", dir: "ltr", hint: "link" },
  linkedin: { type: "url", dir: "ltr", hint: "link" },
  x: { type: "url", dir: "ltr", hint: "link" },
  telegram: { type: "url", dir: "ltr", hint: "link" },
  website: { type: "url", dir: "ltr", hint: "link" },
};

export function ChannelDialog({ open, target, channels, onClose }: { open: boolean; target: SupportChannel | null; channels: SupportChannel[]; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <Body key={target?._id ?? "new"} target={target} channels={channels} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, channels, onClose }: { target: SupportChannel | null; channels: SupportChannel[]; onClose: () => void }) {
  const t = useTranslations("support");
  const common = useTranslations("common");
  const { save } = useSupportChannelActions();

  const [kind, setKind] = useState<ChannelKind>(target?.kind ?? "phone");
  const [value, setValue] = useState(target?.value ?? "");
  const [valueEn, setValueEn] = useState(target?.valueEn ?? "");
  const [label, setLabel] = useState(target?.label ?? { ar: "", en: "" });
  const [order, setOrder] = useState(String(target?.order ?? Math.max(0, ...channels.map((channel) => channel.order)) + 1));
  const [active, setActive] = useState(target?.active ?? true);

  const position = Number(order);
  const labelValid = Boolean(label.ar.trim()) === Boolean(label.en.trim());
  const valid = Boolean(value.trim()) && labelValid && Number.isInteger(position);
  const input = INPUT_OF[kind];

  const submit = () => {
    if (!valid) return;
    save.mutate(
      {
        ...(target ? { id: target._id } : {}),
        kind,
        label: label.ar.trim() ? { ar: label.ar.trim(), en: label.en.trim() } : null,
        value: value.trim(),
        valueEn: kind === "address" ? valueEn.trim() || null : null,
        order: position,
        active,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(target ? "channel.editTitle" : "channel.createTitle")}</DialogTitle>
        <DialogDescription>{t("channel.hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="channel-kind">{t("channel.kind")}</FieldLabel>
          <NativeSelect id="channel-kind" value={kind} onChange={(event) => setKind(event.target.value as ChannelKind)}>
            {CHANNEL_KINDS.map((option) => (
              <option key={option} value={option}>
                {t(`kind.${option}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Field>
          <FieldLabel htmlFor="channel-value">{t(kind === "address" ? "channel.addressAr" : "channel.value")}</FieldLabel>
          <Input id="channel-value" type={input.type} dir={input.dir} autoFocus={!target} value={value} maxLength={VALUE_MAX} onChange={(event) => setValue(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t(`channel.valueHint.${input.hint}`)}</p>
        </Field>

        {kind === "address" && (
          <Field>
            <FieldLabel htmlFor="channel-value-en">{t("channel.addressEn")}</FieldLabel>
            <Input id="channel-value-en" dir="ltr" value={valueEn} maxLength={VALUE_MAX} onChange={(event) => setValueEn(event.target.value)} />
            <p className="text-xs text-muted-foreground">{t("channel.addressEnHint")}</p>
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="channel-label-ar">{t("channel.label")}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input id="channel-label-ar" value={label.ar} maxLength={LABEL_MAX} placeholder={t("form.arabic")} aria-label={t("form.arabic")} onChange={(event) => setLabel({ ...label, ar: event.target.value })} />
            <Input dir="ltr" value={label.en} maxLength={LABEL_MAX} placeholder={t("form.english")} aria-label={t("form.english")} onChange={(event) => setLabel({ ...label, en: event.target.value })} />
          </div>
          <p className={labelValid ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{t("channel.labelHint", { kind: t(`kind.${kind}`) })}</p>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="channel-order">{t("col.order")}</FieldLabel>
            <Input id="channel-order" dir="ltr" inputMode="numeric" value={order} aria-invalid={!Number.isInteger(position)} onChange={(event) => setOrder(event.target.value)} />
          </Field>
          <label className="flex items-center justify-between gap-3 self-end rounded-xl border px-3 py-2 text-sm">
            {t("channel.active")}
            <Switch checked={active} onCheckedChange={(checked) => setActive(Boolean(checked))} />
          </label>
        </div>

        {save.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{save.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={save.isPending}>
          {common("cancel")}
        </Button>
        <Button onClick={submit} disabled={!valid || save.isPending}>
          {save.isPending && <Spinner />}
          {t(target ? "form.save" : "channel.create")}
        </Button>
      </DialogFooter>
    </>
  );
}
