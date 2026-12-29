"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { PasswordField } from "@academyos/frontend-shared/components/custom/password-field";
import { useFetch } from "@/hooks/core/use-fetch";
import { ApiError } from "@/lib/apis/graphql-client";
import { ACTIVATE_ROUTE, HOME_ROUTE, LOGIN_ROUTE } from "@/lib/constants/auth.constant";
import { authMessageFor, decodeLoginCode } from "@/lib/utils/auth-errors";
import { getOrCreateDeviceId, readDeviceName } from "@/lib/utils/device";
import { platformHref } from "@/lib/utils/platform-path";

import ACCEPT_STAFF_CODE from "@/app/(account)/platform/_graphql/accept-staff-code";
import type { EnumKey, Gender } from "@academyos/enums";

const PASSWORD_MIN = 6;

export function ActivateScreen({
  initialCode,
  initialPhone,
  signedIn,
  userName,
}: {
  initialCode: string;
  initialPhone: string;
  signedIn: boolean;
  userName: string | null;
}) {
  const t = useTranslations("activate");
  const router = useRouter();
  const fetchQuery = useFetch();

  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState(initialPhone);
  const [fullname, setFullname] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [gender, setGender] = useState<EnumKey<typeof Gender>>("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [pending, setPending] = useState(false);

  const accept = useMutation({
    mutationFn: () =>
      fetchQuery<{ acceptStaffCode: { platform: string } }>({
        query: ACCEPT_STAFF_CODE,
        variables: { input: { code: code.trim(), identifier: phone.trim() } },
      }).then((data) => data.acceptStaffCode),
    onSuccess: (data) => {
      router.push(platformHref(data.platform, "/"));
      router.refresh();
    },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : t("failed")),
  });

  const returnPath = `${ACTIVATE_ROUTE}?${new URLSearchParams({ code: code.trim(), phone: phone.trim() }).toString()}`;
  const ready = code.trim().length >= 8 && phone.trim().length >= 8;

  const activate = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!ready) return setError(t("missingCode"));
    if (!fullname.trim() || !dateOfBirth) return setError(t("missingProfile"));
    if (password.length < PASSWORD_MIN) return setError(t("shortPassword", { min: PASSWORD_MIN }));
    if (password !== confirm) return setError(t("passwordMismatch"));

    setPending(true);
    const result = await signIn("credentials", {
      action: "activate",
      code: code.trim(),
      identifier: phone.trim(),
      fullname: fullname.trim(),
      password,
      gender,
      dateOfBirth,
      deviceId: getOrCreateDeviceId(),
      deviceName: readDeviceName(),
      redirect: false,
    });
    setPending(false);

    if (!result || result.error) {
      const { code: failure } = decodeLoginCode(result?.code);
      if (failure === "STAFF_ACCOUNT_EXISTS") setNeedsLogin(true);
      setError(authMessageFor(failure));
      return;
    }
    router.push(HOME_ROUTE);
    router.refresh();
  };

  const codeFields = (
    <>
      <Field>
        <FieldLabel htmlFor="code">{t("code")}</FieldLabel>
        <Input
          id="code"
          dir="ltr"
          autoComplete="one-time-code"
          autoFocus={!initialCode}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          className="h-11 text-center font-mono tracking-[0.3em]"
          placeholder="XXXX-XXXX"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
        <Input id="phone" dir="ltr" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="h-11" />
        <FieldDescription>{t("phoneHint")}</FieldDescription>
      </Field>
    </>
  );

  return (
    <div className="w-full max-w-md space-y-5 rounded-3xl border bg-card p-6 shadow-lg sm:p-8">
      <header className="space-y-1 text-center">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{signedIn ? t("signedInBody", { name: userName ?? "" }) : t("body")}</p>
      </header>

      {error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {signedIn ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            if (!ready) return setError(t("missingCode"));
            accept.mutate();
          }}
          noValidate
        >
          <FieldGroup>{codeFields}</FieldGroup>
          <Button type="submit" className="h-11 w-full" disabled={accept.isPending}>
            {accept.isPending && <Spinner />}
            {t("join")}
          </Button>
        </form>
      ) : needsLogin ? (
        <Button nativeButton={false} className="h-11 w-full" render={<Link href={`${LOGIN_ROUTE}?${new URLSearchParams({ next: returnPath })}`} />}>
          {t("signIn")}
        </Button>
      ) : (
        <form className="space-y-4" onSubmit={activate} noValidate>
          <FieldGroup>
            {codeFields}
            <Field>
              <FieldLabel htmlFor="fullname">{t("fullname")}</FieldLabel>
              <Input id="fullname" autoComplete="name" value={fullname} onChange={(event) => setFullname(event.target.value)} className="h-11" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="dateOfBirth">{t("dateOfBirth")}</FieldLabel>
                <Input id="dateOfBirth" type="date" dir="ltr" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} className="h-11" />
              </Field>
              <Field>
                <FieldLabel>{t("gender")}</FieldLabel>
                <div className="flex h-11 rounded-lg bg-muted p-0.5">
                  {(["MALE", "FEMALE"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setGender(option)}
                      className={cn(
                        "flex-1 rounded-[7px] text-sm font-medium transition-colors",
                        gender === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option === "MALE" ? t("male") : t("female")}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
              <PasswordField id="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
              <FieldDescription>{t("passwordHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="confirm">{t("confirmPassword")}</FieldLabel>
              <PasswordField id="confirm" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
            </Field>
          </FieldGroup>
          <Button type="submit" className="h-11 w-full" disabled={pending}>
            {pending && <Spinner />}
            {t("activate")}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("haveAccount")}{" "}
            <Link className="font-medium text-primary hover:underline" href={`${LOGIN_ROUTE}?${new URLSearchParams({ next: returnPath })}`}>
              {t("signIn")}
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
