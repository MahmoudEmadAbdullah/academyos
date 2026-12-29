"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useFormState, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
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
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { IdentifierField } from "@/components/features/auth/identifier-field";
import { PasswordField } from "@academyos/frontend-shared/components/custom/password-field";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { loginSchema, type LoginFormInput } from "@/lib/schemes/auth.schema";
import { authMessageFor, decodeLoginCode } from "@/lib/utils/auth-errors";
import { getOrCreateDeviceId, readDeviceName } from "@/lib/utils/device";

export function LoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const searchParams = useSearchParams();

  const [serverError, setServerError] = useState<string | null>(() => {
    const reason = searchParams.get("reason");
    return reason ? authMessageFor(reason) : null;
  });

  const form = useForm<LoginFormInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { type: "PHONE", identifier: "", country: "", password: "" },
  });

  const values = useWatch({ control: form.control });
  const { errors, isSubmitting } = useFormState({ control: form.control });

  const onSubmit = async (input: LoginFormInput) => {
    setServerError(null);

    const result = await signIn("credentials", {
      type: input.type,
      identifier: input.identifier,
      country: input.type === "PHONE" ? input.country : undefined,
      password: input.password,
      deviceId: getOrCreateDeviceId(),
      deviceName: readDeviceName(),
      redirect: false,
    });

    if (!result || result.error) {
      setServerError(authMessageFor(decodeLoginCode(result?.code).code));
      return;
    }

    router.push(HOME_ROUTE);
    router.refresh();
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel>{t("identifier")}</FieldLabel>
          <IdentifierField
            autoFocus
            disabled={isSubmitting}
            type={values.type ?? "PHONE"}
            onTypeChange={(type) => {
              form.setValue("type", type);
              form.setValue("identifier", "");
              form.clearErrors(["identifier", "country"]);
            }}
            value={values.identifier ?? ""}
            onValueChange={(value) =>
              form.setValue("identifier", value, { shouldValidate: false })
            }
            country={values.country}
            onCountryChange={(country) => form.setValue("country", country)}
            invalid={Boolean(errors.identifier || errors.country)}
          />
          <FieldError errors={[errors.identifier, errors.country]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <PasswordField
            id="password"
            autoComplete="current-password"
            placeholder={t("passwordPlaceholder")}
            disabled={isSubmitting}
            invalid={Boolean(errors.password)}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        {serverError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="h-11 w-full text-sm"
        >
          {isSubmitting && <Spinner />}
          {isSubmitting ? t("loggingIn") : t("login")}
        </Button>

      </FieldGroup>
    </form>
  );
}
