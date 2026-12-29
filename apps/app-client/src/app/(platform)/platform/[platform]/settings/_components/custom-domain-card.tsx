"use client";

import { useForm, useFormState, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowLeft, IconArrowRight, IconWorld } from "@easy-edu/icons";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldDescription, FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { domainSchema, type DomainInput } from "@/lib/schemes/platforms.schema";

import { OptionCard } from "./option-card";

export function CustomDomainCard({
  editable,
  onAdd,
  pending,
}: {
  editable: boolean;
  onAdd: (domain: string) => Promise<boolean>;
  pending: boolean;
}) {
  const t = useTranslations("platformDomains");
  const locale = useLocale();

  const form = useForm<DomainInput>({
    resolver: zodResolver(domainSchema),
    defaultValues: { domain: "" },
  });
  const typed = useWatch({ control: form.control, name: "domain" });
  const { errors } = useFormState({ control: form.control });

  const submit = form.handleSubmit(async (input) => {
    if (await onAdd(input.domain)) form.reset();
  });

  const Forward = locale === "ar" ? IconArrowLeft : IconArrowRight;
  const preview = typed?.trim() || "yourbrand.com";

  return (
    <OptionCard
      icon={IconWorld}
      tone="accent"
      title={t("customTitle")}
      badge={
        <Badge variant="warning" bordered>
          {t("customBadge")}
        </Badge>
      }
      features={[t("customFeature1"), t("customFeature2"), t("customFeature3")]}
      footer={
        editable ? (
          <Button
            type="submit"
            form="domain-form"
            variant="outline"
            className="h-10 w-full border-primary/30 text-primary hover:bg-primary/5"
            disabled={pending}
          >
            {pending ? <Spinner className="size-3.5" /> : null}
            {t("customCta")}
            <Forward className="size-4" />
          </Button>
        ) : (
          <FieldDescription>{t("readOnly")}</FieldDescription>
        )
      }
    >
      <div dir="ltr" className="rounded-xl border bg-muted/40 px-4 py-3">
        <div className="mb-2 flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-destructive/60" />
          <span className="size-2.5 rounded-full bg-warning/60" />
          <span className="size-2.5 rounded-full bg-success/60" />
        </div>
        <p className="truncate font-mono text-sm">
          <span className="text-muted-foreground">https://</span>
          <span className="font-semibold text-primary">{preview}</span>
        </p>
      </div>

      {editable && (
        <form id="domain-form" onSubmit={submit} className="space-y-2" noValidate>
          <label htmlFor="domain" className="text-sm font-medium">
            {t("addLabel")}
          </label>
          <Input
            id="domain"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            placeholder="academy.com"
            disabled={pending}
            aria-invalid={Boolean(errors.domain)}
            className="h-11 font-mono text-start"
            {...form.register("domain")}
          />
          {errors.domain ? (
            <FieldError errors={[errors.domain]} />
          ) : (
            <FieldDescription>{t("customHint")}</FieldDescription>
          )}
        </form>
      )}
    </OptionCard>
  );
}
