"use client";

import { useForm, useFormState, useWatch } from "react-hook-form";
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
import { IdentifierField } from "@/components/features/auth/identifier-field";
import { useCheckIdentifier } from "../../_hooks/use-signup";
import { ApiError } from "@/lib/apis/graphql-client";
import { identifierSchema, type IdentifierInput } from "@/lib/schemes/auth.schema";
import { authMessageFor } from "@/lib/utils/auth-errors";
import type { IdentifierType } from "@/lib/types/auth";

export type IdentifierResult = {
  identifier: string;
  type: IdentifierType;
  country?: string;
  token: string;
};

export function IdentifierStep({
  defaults,
  onDone,
}: {
  defaults?: Partial<IdentifierInput>;
  onDone: (result: IdentifierResult) => void;
}) {
  const t = useTranslations("auth");
  const check = useCheckIdentifier();

  const form = useForm<IdentifierInput>({
    resolver: zodResolver(identifierSchema),
    defaultValues: {
      type: defaults?.type ?? "PHONE",
      identifier: defaults?.identifier ?? "",
      country: defaults?.country ?? "",
    },
  });

  const values = useWatch({ control: form.control });
  const { errors } = useFormState({ control: form.control });

  const onSubmit = async (input: IdentifierInput) => {
    try {
      const result = await check.mutateAsync({
        identifier: input.identifier,
        type: input.type,
        country: input.type === "PHONE" ? input.country : undefined,
      });

      if (!result.success || !result.token) return;

      onDone({
        identifier: input.identifier,
        type: input.type,
        country: input.country,
        token: result.token,
      });
    } catch {
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel>{t("identifier")}</FieldLabel>
          <IdentifierField
            autoFocus
            disabled={check.isPending}
            type={values.type ?? "PHONE"}
            onTypeChange={(type) => {
              form.setValue("type", type);
              form.setValue("identifier", "");
              form.clearErrors(["identifier", "country"]);
            }}
            value={values.identifier ?? ""}
            onValueChange={(value) => form.setValue("identifier", value)}
            country={values.country}
            onCountryChange={(country) => form.setValue("country", country)}
            invalid={Boolean(errors.identifier || errors.country)}
          />
          <FieldError errors={[errors.identifier, errors.country]} />
          <p className="text-xs text-muted-foreground">{t("otpHint")}</p>
        </Field>

        {check.isError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {check.error instanceof ApiError
                ? authMessageFor(check.error.code)
                : authMessageFor("UNKNOWN")}
            </AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={check.isPending}
          className="h-11 w-full text-sm"
        >
          {check.isPending && <Spinner />}
          {t("sendOtp")}
        </Button>
      </FieldGroup>
    </form>
  );
}
