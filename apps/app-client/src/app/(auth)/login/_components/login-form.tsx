"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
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
import { useRetryCountdown } from "@/hooks/core/use-retry-countdown";
import {
  FORGOT_PASSWORD_ROUTE,
  HOME_ROUTE,
  REGISTER_ROUTE,
} from "@/lib/constants/auth.constant";
import { loginSchema, type LoginFormInput } from "@/lib/schemes/auth.schema";
import { authMessageFor, decodeLoginCode } from "@/lib/utils/auth-errors";
import { getOrCreateDeviceId, readDeviceName } from "@/lib/utils/device";

export function LoginForm({
  defaultEmail,
  notice,
}: {
  defaultEmail?: string;
  notice?: string;
} = {}) {
  const t = useTranslations("auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const retry = useRetryCountdown();

  const [serverError, setServerError] = useState<string | null>(() => {
    if (notice) return notice;
    const reason = searchParams.get("reason");
    return reason ? authMessageFor(reason) : null;
  });

  const form = useForm<LoginFormInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: defaultEmail
      ? { type: "EMAIL", identifier: defaultEmail, country: "", password: "" }
      : { type: "PHONE", identifier: "", country: "", password: "" },
  });

  const values = useWatch({ control: form.control });
  const { errors, isSubmitting } = useFormState({ control: form.control });

  const onSubmit = async (input: LoginFormInput) => {
    setServerError(null);

    const result = await signIn("credentials", {
      action: "login",
      type: input.type,
      identifier: input.identifier,
      country: input.type === "PHONE" ? input.country : undefined,
      password: input.password,
      deviceId: getOrCreateDeviceId(),
      deviceName: readDeviceName(),
      redirect: false,
    });

    if (!result || result.error) {
      const { code, retryAfterSec } = decodeLoginCode(result?.code);
      setServerError(authMessageFor(code));
      if (code === "OTP_TOO_MANY_ATTEMPTS") retry.start(retryAfterSec ?? 60);
      return;
    }

    const next = searchParams.get("next");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : HOME_ROUTE);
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
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
            <Link
              href={FORGOT_PASSWORD_ROUTE}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              {t("forgotPassword")}
            </Link>
          </div>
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
          disabled={isSubmitting || retry.isBlocked}
          className="h-11 w-full text-sm"
        >
          {isSubmitting && <Spinner />}
          {retry.isBlocked
            ? t("retryIn", { time: retry.label })
            : isSubmitting
              ? t("loggingIn")
              : t("login")}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link
            href={REGISTER_ROUTE}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t("createAccount")}
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
