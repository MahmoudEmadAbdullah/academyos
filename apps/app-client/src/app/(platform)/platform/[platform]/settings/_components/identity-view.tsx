"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFormState, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconAlertCircle,
  IconCalendar,
  IconCash,
  IconCheck,
  IconExternalLink,
  IconLink,
  IconPalette,
  IconSparkles,
  IconWorld,
  type TablerIcon,
} from "@easy-edu/icons";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "cn";

import { CurrencySelect } from "@/components/custom/currency-select";
import { IconBadge } from "@/components/custom/icon-badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useCountries } from "@/hooks/metadata/use-countries";
import { useCurrencies } from "@/hooks/metadata/use-currencies";
import { ApiError } from "@/lib/apis/graphql-client";
import {
  platformGeneralSchema,
  type PlatformGeneralInput,
} from "@/lib/schemes/platforms.schema";

import { useUpdatePlatform } from "../_hooks/use-platform-settings";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { LogoPicker } from "./logo-picker";

const DESCRIPTION_MAX = 200;

const SAMPLE_PRICE = 1250;

export function IdentityView() {
  const t = useTranslations("platformSettings");
  const locale = useLocale();
  const date = useDateFormat();
  const router = useRouter();
  const { platform, can } = usePlatform();
  const countries = useCountries();
  const currencies = useCurrencies();
  const update = useUpdatePlatform();
  const [saved, setSaved] = useState(false);

  const editable = can("PLATFORM_SETTINGS_WRITE");

  const form = useForm<PlatformGeneralInput>({
    resolver: zodResolver(platformGeneralSchema),
    defaultValues: {
      name: platform.name,
      description: platform.description ?? "",
      country: platform.settings?.country?._id ?? "",
      currency: platform.settings?.currency?._id ?? "",
    },
  });
  const values = useWatch({ control: form.control });
  const { errors, isSubmitting, isDirty } = useFormState({ control: form.control });

  const name = values.name?.trim() || platform.name;
  const description = values.description?.trim() ?? "";
  const currency = currencies.data?.find((item) => item._id === values.currency);

  const onSubmit = async (input: PlatformGeneralInput) => {
    setSaved(false);
    try {
      await update.mutateAsync({
        name: input.name.trim(),
        description: input.description?.trim() || undefined,
        country: input.country || undefined,
        currency: input.currency || undefined,
      });
      setSaved(true);
      form.reset(input);
      router.refresh();
    } catch {
    }
  };

  const host = platform.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const active = platform.status === "ACTIVE";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{t("identityTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("identitySubtitle")}</p>
      </header>

      <section className="relative overflow-hidden rounded-2xl border bg-card">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-secondary via-card to-(--coral-100)/40"
        />

        <div className="relative space-y-4 p-5 md:p-7">
          <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <IconSparkles className="size-4" />
            {t("livePreview")}
          </p>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <SafeImage
              src={platform.logo?.fileUrl}
              alt={name}
              className="size-24 shrink-0 rounded-2xl border bg-background shadow-sm md:size-28"
              imgClassName="object-contain p-2"
              fallback={
                <span className="text-4xl font-semibold text-primary" aria-hidden>
                  {name.charAt(0)}
                </span>
              }
            />

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="truncate text-2xl font-semibold md:text-3xl">{name}</h2>
                <Badge variant={active ? "success" : "destructive"} bordered size="lg">
                  <span
                    className={cn("size-1.5 rounded-full", active ? "bg-success" : "bg-destructive")}
                  />
                  {active ? t("statusActive") : t("statusSuspended")}
                </Badge>
              </div>

              <p
                className={cn(
                  "line-clamp-2 max-w-3xl text-sm leading-relaxed",
                  description ? "text-muted-foreground" : "text-muted-foreground/60 italic",
                )}
              >
                {description || t("descriptionEmpty")}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background/80 ps-2.5 pe-1">
                  <IconLink className="size-3.5 text-muted-foreground" />
                  <span className="font-mono">
                    <LtrText>{host}</LtrText>
                  </span>
                  <CopyButton value={platform.url} />
                </span>

                <a
                  href={platform.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 font-medium text-primary hover:bg-primary/5"
                >
                  <IconExternalLink className="size-3.5" />
                  {t("visitPlatform")}
                </a>

                {platform.createdAt && (
                  <span className="inline-flex h-8 items-center gap-1.5 px-2 text-muted-foreground">
                    <IconCalendar className="size-3.5" />
                    {t("since", { date: date.long(platform.createdAt) })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Panel icon={IconPalette} title={t("visualTitle")} subtitle={t("visualSubtitle")}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_13rem]">
            <div className="space-y-5">
              <Field>
                <FieldLabel htmlFor="name">{t("nameLabel")}</FieldLabel>
                <Input
                  id="name"
                  disabled={!editable || isSubmitting}
                  aria-invalid={Boolean(errors.name)}
                  className="h-10"
                  {...form.register("name")}
                />
                {errors.name ? (
                  <FieldError errors={[errors.name]} />
                ) : (
                  <FieldDescription>{t("nameHint")}</FieldDescription>
                )}
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="description">{t("descriptionLabel")}</FieldLabel>
                  <span
                    data-num
                    className={cn(
                      "text-xs",
                      description.length > DESCRIPTION_MAX
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {description.length}/{DESCRIPTION_MAX}
                  </span>
                </div>
                <Textarea
                  id="description"
                  rows={5}
                  disabled={!editable || isSubmitting}
                  aria-invalid={Boolean(errors.description)}
                  placeholder={t("descriptionPlaceholder")}
                  className="resize-none leading-relaxed"
                  {...form.register("description")}
                />
                {errors.description ? (
                  <FieldError errors={[errors.description]} />
                ) : (
                  <FieldDescription>{t("descriptionHint")}</FieldDescription>
                )}
              </Field>
            </div>

            <LogoPicker name={name} />
          </div>
        </Panel>

        <Panel icon={IconWorld} title={t("regionalTitle")} subtitle={t("regionalSubtitle")}>
          <div className="space-y-5">
            <Field>
              <FieldLabel htmlFor="country">{t("countryLabel")}</FieldLabel>
              <select
                id="country"
                disabled={!editable || isSubmitting || countries.isPending}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                value={values.country ?? ""}
                onChange={(event) =>
                  form.setValue("country", event.target.value, { shouldDirty: true })
                }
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
              onChange={(next) => form.setValue("currency", next, { shouldDirty: true })}
              country={values.country}
              disabled={!editable || isSubmitting}
            />

            <div className="rounded-xl border border-dashed border-primary/25 bg-secondary/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <IconCash className="size-4" />
                {t("samplePrice")}
              </p>
              {currency ? (
                <p className="mt-2 flex items-baseline justify-between gap-2">
                  <span data-num className="text-2xl font-semibold">
                    {formatPrice(SAMPLE_PRICE, currency.currencyCode, locale)}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {currency.currencyCode}
                  </span>
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">{t("samplePriceEmpty")}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">{t("samplePriceHint")}</p>
            </div>
          </div>
        </Panel>
      </div>

      {update.isError && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>
            {update.error instanceof ApiError ? update.error.message : t("saveError")}
          </AlertDescription>
        </Alert>
      )}

      {editable && (isDirty || (saved && !isDirty)) && (
        <div className="sticky bottom-4 z-10">
          <div className="flex items-center justify-between gap-3 rounded-xl border bg-card/95 px-4 py-3 shadow-lg backdrop-blur">
            {isDirty ? (
              <>
                <p className="text-sm text-muted-foreground">{t("unsaved")}</p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isSubmitting}
                    onClick={() => form.reset()}
                  >
                    {t("discard")}
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Spinner className="size-3.5" />}
                    {t("save")}
                  </Button>
                </div>
              </>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-success">
                <IconCheck className="size-4" />
                {t("saved")}
              </p>
            )}
          </div>
        </div>
      )}

      {!editable && <p className="text-xs text-muted-foreground">{t("readOnly")}</p>}
    </form>
  );
}

function formatPrice(amount: number, code: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: code }).format(amount);
  } catch {
    return `${amount.toLocaleString(locale)} ${code}`;
  }
}

function Panel({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: TablerIcon;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex items-center gap-3 border-b px-5 py-4 md:px-6">
        <IconBadge icon={icon} className="rounded-xl" />
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </header>
      <div className="p-5 md:p-6">{children}</div>
    </section>
  );
}
