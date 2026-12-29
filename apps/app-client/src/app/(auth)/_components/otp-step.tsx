"use client";

import { useEffect } from "react";
import { useForm, useFormState } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowRight as ArrowRight, IconAlertCircle as AlertCircle } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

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
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { useResendOtp, useVerifyOtp } from "../_hooks/use-signup";
import { useRetryCountdown } from "@/hooks/core/use-retry-countdown";
import { ApiError } from "@/lib/apis/graphql-client";
import { otpSchema, type OtpInput } from "@/lib/schemes/auth.schema";
import { authMessageFor } from "@/lib/utils/auth-errors";

const RESEND_COOLDOWN_SEC = 60;

export function OtpStep({
  challengeToken,
  identifier,
  onTokenRefreshed,
  onDone,
  onBack,
}: {
  challengeToken: string;
  identifier: string;
  onTokenRefreshed: (token: string) => void;
  onDone: (verifiedToken: string) => void;
  onBack: () => void;
}) {
  const t = useTranslations("auth");
  const verify = useVerifyOtp();
  const resend = useResendOtp();
  const cooldown = useRetryCountdown();

  const form = useForm<OtpInput>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });
  const { errors } = useFormState({ control: form.control });

  useEffect(() => {
    cooldown.start(RESEND_COOLDOWN_SEC);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = async (input: OtpInput) => {
    try {
      const result = await verify.mutateAsync({
        token: challengeToken,
        otp: input.otp,
      });
      if (result.success && result.token) onDone(result.token);
    } catch {
    }
  };

  const handleResend = async () => {
    try {
      const result = await resend.mutateAsync(challengeToken);
      if (result.success && result.token) {
        onTokenRefreshed(result.token);
        form.reset();
        cooldown.start(RESEND_COOLDOWN_SEC);
      }
    } catch {
    }
  };

  const failure = verify.error ?? resend.error;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="otp">{t("otpLabel")}</FieldLabel>
          <Input
            id="otp"
            dir="ltr"
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={5}
            placeholder="—————"
            disabled={verify.isPending}
            aria-invalid={Boolean(errors.otp)}
            className="h-14 text-center text-2xl tracking-[0.6em] tabular-nums"
            {...form.register("otp")}
          />
          {errors.otp ? (
            <FieldError errors={[errors.otp]} />
          ) : (
            <FieldDescription>
              {t("otpSentTo")} <LtrText>{identifier}</LtrText>
            </FieldDescription>
          )}
        </Field>

        {failure && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {failure instanceof ApiError
                ? authMessageFor(failure.code)
                : authMessageFor("UNKNOWN")}
            </AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={verify.isPending}
          className="h-11 w-full text-sm"
        >
          {verify.isPending && <Spinner />}
          {t("verifyOtp")}
        </Button>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowRight className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
            {t("changeIdentifier")}
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown.isBlocked || resend.isPending}
            className="font-semibold text-primary underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline"
          >
            {cooldown.isBlocked
              ? t("resendIn", { time: cooldown.label })
              : t("resend")}
          </button>
        </div>
      </FieldGroup>
    </form>
  );
}
