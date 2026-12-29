"use client";

import { useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconAlertCircle as AlertCircle } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useUpdateProfile } from "../_hooks/use-account";
import { ApiError } from "@/lib/apis/graphql-client";
import { accountSchema, type AccountInput } from "@/lib/schemes/auth.schema";
import type { AuthUser, UpdateProfileInput } from "@/lib/types/auth";
import { authMessageFor } from "@/lib/utils/auth-errors";

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

const toDateInput = (value?: string | null): string =>
  value ? value.slice(0, 10) : "";

export function IdentityForm({
  user,
  onDone,
}: {
  user: AuthUser;
  onDone: () => void;
}) {
  const t = useTranslations("profile");
  const update = useUpdateProfile();
  const [saved, setSaved] = useState(false);

  const initial: AccountInput = {
    fullname: user.fullname,
    gender: user.gender,
    dateOfBirth: toDateInput(user.dateOfBirth),
    language: user.language,
  };

  const form = useForm<AccountInput>({
    resolver: zodResolver(accountSchema),
    defaultValues: initial,
  });
  const { errors } = useFormState({ control: form.control });

  const onSubmit = async (input: AccountInput) => {
    const changed: UpdateProfileInput = {};
    if (input.fullname !== initial.fullname) changed.fullname = input.fullname;
    if (input.gender !== initial.gender) changed.gender = input.gender;
    if (input.dateOfBirth !== initial.dateOfBirth)
      changed.dateOfBirth = input.dateOfBirth;
    if (input.language !== initial.language) changed.language = input.language;

    if (Object.keys(changed).length === 0) {
      onDone();
      return;
    }

    try {
      const result = await update.mutateAsync(changed);
      if (result.success) {
        setSaved(true);
        onDone();
      }
    } catch {
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="fullname">{t("fullname")}</FieldLabel>
          <Input
            id="fullname"
            autoFocus
            disabled={update.isPending}
            aria-invalid={Boolean(errors.fullname)}
            className="h-10"
            {...form.register("fullname")}
          />
          <FieldError errors={[errors.fullname]} />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="gender">{t("gender")}</FieldLabel>
            <select
              id="gender"
              disabled={update.isPending}
              className={SELECT_CLASS}
              {...form.register("gender")}
            >
              <option value="MALE">{t("male")}</option>
              <option value="FEMALE">{t("female")}</option>
            </select>
            <FieldError errors={[errors.gender]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="dateOfBirth">{t("dateOfBirth")}</FieldLabel>
            <Input
              id="dateOfBirth"
              type="date"
              dir="ltr"
              disabled={update.isPending}
              aria-invalid={Boolean(errors.dateOfBirth)}
              className="h-10"
              {...form.register("dateOfBirth")}
            />
            <FieldError errors={[errors.dateOfBirth]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="language">{t("language")}</FieldLabel>
            <select
              id="language"
              disabled={update.isPending}
              className={SELECT_CLASS}
              {...form.register("language")}
            >
              <option value="AR">{t("languageAr")}</option>
              <option value="EN">{t("languageEn")}</option>
            </select>
            <FieldError errors={[errors.language]} />
          </Field>
        </div>

        <p className="text-xs text-muted-foreground">{t("languageHint")}</p>

        {update.isError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {update.error instanceof ApiError
                ? authMessageFor(update.error.code)
                : authMessageFor("UNKNOWN")}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" disabled={update.isPending || saved}>
            {update.isPending && <Spinner className="size-3.5" />}
            {t("save")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={update.isPending}
            onClick={onDone}
          >
            {t("cancel")}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
