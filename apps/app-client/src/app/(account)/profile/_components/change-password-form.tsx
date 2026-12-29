"use client";

import { useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconCircleCheck as CheckCircle2,
  IconKey as KeyRound,
  IconAlertCircle as AlertCircle,
} from "@easy-edu/icons";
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
import { useChangePassword } from "../_hooks/use-account";
import { ApiError } from "@/lib/apis/graphql-client";
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from "@/lib/schemes/auth.schema";
import { authMessageFor } from "@/lib/utils/auth-errors";

const EMPTY: ChangePasswordInput = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export function ChangePasswordForm() {
  const t = useTranslations("profile");
  const [open, setOpen] = useState(false);
  const [revoked, setRevoked] = useState<number | null>(null);
  const change = useChangePassword();

  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });
  const { errors } = useFormState({ control: form.control });

  const close = () => {
    setOpen(false);
    form.reset(EMPTY);
    change.reset();
  };

  const onSubmit = async (input: ChangePasswordInput) => {
    setRevoked(null);
    try {
      const result = await change.mutateAsync({
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
      });
      if (result.success) {
        setRevoked(result.revokedSessions);
        setOpen(false);
        form.reset(EMPTY);
      }
    } catch {
    }
  };

  if (!open) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
          <KeyRound className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t("passwordTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("passwordHint")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            {t("passwordAction")}
          </Button>
        </div>

        {revoked !== null && (
          <Alert>
            <CheckCircle2 />
            <AlertDescription>
              {revoked > 0
                ? t("passwordDoneRevoked", { count: revoked })
                : t("passwordDone")}
            </AlertDescription>
          </Alert>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4 rounded-lg border border-border p-3"
      noValidate
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="currentPassword">{t("currentPassword")}</FieldLabel>
          <PasswordField
            id="currentPassword"
            autoFocus
            autoComplete="current-password"
            disabled={change.isPending}
            invalid={Boolean(errors.currentPassword)}
            {...form.register("currentPassword")}
          />
          <FieldError errors={[errors.currentPassword]} />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="newPassword">{t("newPassword")}</FieldLabel>
            <PasswordField
              id="newPassword"
              autoComplete="new-password"
              disabled={change.isPending}
              invalid={Boolean(errors.newPassword)}
              {...form.register("newPassword")}
            />
            <FieldError errors={[errors.newPassword]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="confirmNewPassword">{t("confirmPassword")}</FieldLabel>
            <PasswordField
              id="confirmNewPassword"
              autoComplete="new-password"
              disabled={change.isPending}
              invalid={Boolean(errors.confirmPassword)}
              {...form.register("confirmPassword")}
            />
            <FieldError errors={[errors.confirmPassword]} />
          </Field>
        </div>

        <p className="text-xs text-muted-foreground">{t("passwordRevokeNote")}</p>

        {change.isError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {change.error instanceof ApiError
                ? authMessageFor(change.error.code)
                : authMessageFor("UNKNOWN")}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" disabled={change.isPending}>
            {change.isPending && <Spinner className="size-3.5" />}
            {t("passwordSave")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={change.isPending}
            onClick={close}
          >
            {t("cancel")}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
