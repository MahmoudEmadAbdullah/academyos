"use client";

import { useState } from "react";
import { useForm, useFormState, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconCheck as Check,
  IconAlertCircle as AlertCircle,
  IconX as X,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { CurrencySelect } from "@/components/custom/currency-select";
import { useCountries } from "@/hooks/metadata/use-countries";
import { useLanguages } from "@/hooks/metadata/use-languages";
import { useSubdomainCheck } from "@/hooks/platforms/use-subdomain-check";
import { ApiError } from "@/lib/apis/graphql-client";
import {
  createPlatformSchema,
  type CreatePlatformFormInput,
} from "@/lib/schemes/platforms.schema";
import type { Platform } from "@/lib/types/platforms";

import { useCreatePlatform } from "../_hooks/use-create-platform";

const PLATFORM_DOMAIN =
  process.env.NEXT_PUBLIC_MAIN_PLATFORM_DOMAIN ?? "academyos.example";

export function CreatePlatformForm({
  onCreated,
  onCancel,
}: {
  onCreated: (platform: Platform) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("platforms");
  const [serverError, setServerError] = useState<string | null>(null);

  const countries = useCountries();
  const languages = useLanguages();
  const create = useCreatePlatform();

  const form = useForm<CreatePlatformFormInput>({
    resolver: zodResolver(createPlatformSchema),
    defaultValues: {
      name: "",
      subdomain: "",
      description: "",
      country: "",
      currency: "",
      locale: "ar",
    },
  });

  const values = useWatch({ control: form.control });
  const { errors, isSubmitting } = useFormState({ control: form.control });

  const subdomain = values.subdomain ?? "";
  const check = useSubdomainCheck(subdomain, !errors.subdomain);
  const checking = check.isFetching || check.isStale;
  const available = !checking && check.data?.available === true;
  const taken = !checking && check.data?.available === false;

  const onSubmit = async (input: CreatePlatformFormInput) => {
    setServerError(null);
    try {
      const result = await create.mutateAsync({
        name: input.name.trim(),
        subdomain: input.subdomain.trim().toLowerCase(),
        description: input.description?.trim() || undefined,
        country: input.country || undefined,
        currency: input.currency || undefined,
        locale: input.locale || undefined,
      });
      if (result.success) onCreated(result.platform);
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : t("createError"),
      );
    }
  };

  const selectClass =
    "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{t("nameLabel")}</FieldLabel>
          <Input
            id="name"
            autoFocus
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.name)}
            placeholder={t("namePlaceholder")}
            className="h-10"
            {...form.register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="subdomain">{t("subdomainLabel")}</FieldLabel>

          <div
            className={cn(
              "flex h-10 items-stretch overflow-hidden rounded-lg border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
              (errors.subdomain || taken) && "border-destructive",
              available && "border-success/60",
            )}
          >
            <Input
              id="subdomain"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              disabled={isSubmitting}
              placeholder="my-school"
              className="h-full flex-1 rounded-none border-0 bg-transparent px-3 text-start focus-visible:ring-0"
              {...form.register("subdomain", {
                setValueAs: (value: string) =>
                  value.toLowerCase().replace(/\s+/g, "-"),
              })}
            />
            <span
              dir="ltr"
              className="flex shrink-0 items-center gap-2 border-s border-input bg-muted/40 px-3 text-sm text-muted-foreground"
            >
              {checking && subdomain.length >= 3 && (
                <Spinner className="size-3.5" />
              )}
              {available && <Check className="size-3.5 text-success" />}
              {taken && <X className="size-3.5 text-destructive" />}
              .{PLATFORM_DOMAIN}
            </span>
          </div>

          {errors.subdomain ? (
            <FieldError errors={[errors.subdomain]} />
          ) : taken ? (
            <FieldError>{check.data?.message}</FieldError>
          ) : available ? (
            <FieldDescription className="text-success">
              {check.data?.message}
            </FieldDescription>
          ) : (
            <FieldDescription>{t("subdomainHint")}</FieldDescription>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="description">{t("descriptionLabel")}</FieldLabel>
          <Input
            id="description"
            disabled={isSubmitting}
            placeholder={t("descriptionPlaceholder")}
            className="h-10"
            {...form.register("description")}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="country">{t("countryLabel")}</FieldLabel>
            <select
              id="country"
              disabled={isSubmitting || countries.isPending}
              className={selectClass}
              {...form.register("country")}
            >
              <option value="">{t("countryNone")}</option>
              {countries.data?.map((country) => (
                <option key={country._id} value={country._id}>
                  {country.name}
                </option>
              ))}
            </select>
          </Field>

          <CurrencySelect
            value={values.currency ?? ""}
            onChange={(currency) => form.setValue("currency", currency)}
            country={values.country}
            disabled={isSubmitting}
          />

          <Field>
            <FieldLabel htmlFor="locale">{t("localeLabel")}</FieldLabel>
            <select
              id="locale"
              disabled={isSubmitting || languages.isPending}
              className={selectClass}
              {...form.register("locale")}
            >
              {languages.data
                ?.filter((language) => language.active)
                .map((language) => (
                  <option key={language._id} value={language.code}>
                    {language.nativeName}
                  </option>
                ))}
            </select>
          </Field>
        </div>

        {serverError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="submit"
            size="lg"
            className="h-10 text-sm"
            disabled={isSubmitting || checking || taken}
          >
            {isSubmitting && <Spinner />}
            {t("create")}
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
              {t("cancel")}
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  );
}
