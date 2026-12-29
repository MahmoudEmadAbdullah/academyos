"use client";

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
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { PasswordField } from "@academyos/frontend-shared/components/custom/password-field";
import { useResetPassword } from "../_hooks/use-password-reset";
import { ApiError } from "@/lib/apis/graphql-client";
import {
  newPasswordSchema,
  type NewPasswordInput,
} from "@/lib/schemes/auth.schema";
import { authMessageFor } from "@/lib/utils/auth-errors";

export function NewPasswordStep({
  verifiedToken,
  onDone,
  onExpired,
}: {
  verifiedToken: string;
  onDone: (revokedSessions: number) => void;
  onExpired: () => void;
}) {
  const t = useTranslations("auth");
  const reset = useResetPassword();

  const form = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors } = useFormState({ control: form.control });

  const onSubmit = async (input: NewPasswordInput) => {
    try {
      const result = await reset.mutateAsync({
        token: verifiedToken,
        password: input.password,
      });
      if (result.success) onDone(result.revokedSessions);
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.code === "OTP_EXPIRED" || error.code === "OTP_NOT_VERIFIED")
      ) {
        onExpired();
      }
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="password">{t("newPassword")}</FieldLabel>
          <PasswordField
            id="password"
            autoFocus
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            disabled={reset.isPending}
            invalid={Boolean(errors.password)}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="confirmPassword">{t("confirmPassword")}</FieldLabel>
          <PasswordField
            id="confirmPassword"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            disabled={reset.isPending}
            invalid={Boolean(errors.confirmPassword)}
            {...form.register("confirmPassword")}
          />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>

        {reset.isError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {reset.error instanceof ApiError
                ? authMessageFor(reset.error.code)
                : authMessageFor("UNKNOWN")}
            </AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={reset.isPending}
          className="h-11 w-full text-sm"
        >
          {reset.isPending && <Spinner />}
          {t("savePassword")}
        </Button>
      </FieldGroup>
    </form>
  );
}
