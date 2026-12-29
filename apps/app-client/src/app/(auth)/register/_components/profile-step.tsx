"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFormState, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { IconAlertCircle as AlertCircle } from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { PasswordField } from "@academyos/frontend-shared/components/custom/password-field";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { CUSTOMER_SEGMENTS, HEARD_FROM_OPTIONS, STUDENT_BANDS } from "@/lib/constants/marketing.constant";
import { profileSchema, type ProfileInput } from "@/lib/schemes/auth.schema";
import { authMessageFor, decodeLoginCode } from "@/lib/utils/auth-errors";
import { getOrCreateDeviceId, readDeviceName } from "@/lib/utils/device";
import { readBrowserAttribution } from "@/lib/utils/attribution";
import { forgetReferral, normalizeReferralCode, readReferral } from "@/lib/utils/referral";

export function ProfileStep({
  verifiedToken,
  onExpired,
}: {
  verifiedToken: string;
  onExpired: () => void;
}) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [linkedCode] = useState(readReferral);
  const [referral, setReferral] = useState(linkedCode ?? "");

  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullname: "",
      gender: "MALE",
      dateOfBirth: "",
      password: "",
      confirmPassword: "",
      heardFrom: undefined,
      segment: "",
      students: "",
    },
  });
  const gender = useWatch({ control: form.control, name: "gender" });
  const { errors, isSubmitting } = useFormState({ control: form.control });

  const onSubmit = async (input: ProfileInput) => {
    setServerError(null);
    const referralCode = normalizeReferralCode(referral);

    const result = await signIn("credentials", {
      action: "register",
      token: verifiedToken,
      fullname: input.fullname,
      gender: input.gender,
      dateOfBirth: input.dateOfBirth,
      password: input.password,
      deviceId: getOrCreateDeviceId(),
      deviceName: readDeviceName(),
      ...(referralCode ? { referralCode, referralVia: referralCode === linkedCode ? "link" : "code" } : {}),
      attribution: readBrowserAttribution(),
      heardFrom: input.heardFrom,
      ...(input.segment ? { segment: input.segment } : {}),
      ...(input.students ? { students: input.students } : {}),
      redirect: false,
    });

    if (!result || result.error) {
      const { code } = decodeLoginCode(result?.code);
      setServerError(authMessageFor(code));
      if (code === "OTP_EXPIRED" || code === "OTP_NOT_VERIFIED") onExpired();
      return;
    }

    if (referralCode) forgetReferral();
    router.push(HOME_ROUTE);
    router.refresh();
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
      data-auth-tall
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="fullname">{t("fullname")}</FieldLabel>
          <Input
            id="fullname"
            autoFocus
            autoComplete="name"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.fullname)}
            className="h-11"
            {...form.register("fullname")}
          />
          <FieldError errors={[errors.fullname]} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="dateOfBirth">{t("dateOfBirth")}</FieldLabel>
            <Input
              id="dateOfBirth"
              type="date"
              dir="ltr"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.dateOfBirth)}
              className="h-11"
              {...form.register("dateOfBirth")}
            />
            <FieldError errors={[errors.dateOfBirth]} />
          </Field>

          <Field>
            <FieldLabel>{t("gender")}</FieldLabel>
            <div className="flex h-11 rounded-lg bg-muted p-0.5">
              {(["MALE", "FEMALE"] as const).map((option) => {
                const active = gender === option;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => form.setValue("gender", option)}
                    className={cn(
                      "flex-1 rounded-[7px] text-sm font-medium transition-colors",
                      active
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option === "MALE" ? t("male") : t("female")}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="heardFrom">{t("heardFrom")}</FieldLabel>
          <NativeSelect
            id="heardFrom"
            defaultValue=""
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.heardFrom)}
            className="h-11"
            {...form.register("heardFrom")}
          >
            <option value="" disabled>
              {t("choose")}
            </option>
            {HEARD_FROM_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {t(`heardFromOption.${option}`)}
              </option>
            ))}
          </NativeSelect>
          <FieldError errors={[errors.heardFrom]} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="segment">{t("segment")}</FieldLabel>
            <NativeSelect id="segment" disabled={isSubmitting} className="h-11" {...form.register("segment")}>
              <option value="">{t("optional")}</option>
              {CUSTOMER_SEGMENTS.map((option) => (
                <option key={option} value={option}>
                  {t(`segmentOption.${option}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field>
            <FieldLabel htmlFor="students">{t("students")}</FieldLabel>
            <NativeSelect id="students" disabled={isSubmitting} className="h-11" {...form.register("students")}>
              <option value="">{t("optional")}</option>
              {STUDENT_BANDS.map((option) => (
                <option key={option} value={option}>
                  {t(`studentsOption.${option}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <PasswordField
            id="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            disabled={isSubmitting}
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
            disabled={isSubmitting}
            invalid={Boolean(errors.confirmPassword)}
            {...form.register("confirmPassword")}
          />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="referral">{t("referralCode")}</FieldLabel>
          <Input
            id="referral"
            dir="ltr"
            autoComplete="off"
            maxLength={20}
            disabled={isSubmitting}
            value={referral}
            onChange={(event) => setReferral(event.target.value.toUpperCase())}
            className="h-11 font-mono tracking-wide"
          />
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
          {t("createAccount")}
        </Button>
      </FieldGroup>
    </form>
  );
}
