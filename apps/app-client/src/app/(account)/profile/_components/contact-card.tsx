"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconMail as Mail,
  IconPhone as Phone,
  IconPlus as Plus,
  IconRosetteDiscountCheck as BadgeCheck,
  IconShieldExclamation as ShieldAlert,
  IconUser as UserRound,
  IconAlertCircle as AlertCircle,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@academyos/frontend-shared/components/ui/card";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Label } from "@academyos/frontend-shared/components/ui/label";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { IdentifierField } from "@/components/features/auth/identifier-field";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import {
  useAddIdentifier,
  useConfirmIdentifier,
  useResendIdentifierOtp,
} from "../_hooks/use-identifier";
import { useRetryCountdown } from "@/hooks/core/use-retry-countdown";
import { ApiError } from "@/lib/apis/graphql-client";
import { authMessageFor } from "@/lib/utils/auth-errors";
import type { AuthUser, IdentifierType } from "@/lib/types/auth";

const RESEND_COOLDOWN_SEC = 60;

export function ContactCard({ user }: { user: AuthUser }) {
  const t = useTranslations("profile");
  const router = useRouter();

  const [adding, setAdding] = useState<IdentifierType | null>(null);
  const [value, setValue] = useState("");
  const [country, setCountry] = useState<string | undefined>();
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [otp, setOtp] = useState("");

  const add = useAddIdentifier();
  const confirm = useConfirmIdentifier();
  const resend = useResendIdentifierOtp();
  const cooldown = useRetryCountdown();

  const reset = () => {
    setAdding(null);
    setValue("");
    setChallengeToken(null);
    setOtp("");
    add.reset();
    confirm.reset();
    resend.reset();
    cooldown.stop();
  };

  const startAdding = (type: IdentifierType) => {
    reset();
    setAdding(type);
  };

  const submitIdentifier = async () => {
    if (!adding) return;
    try {
      const result = await add.mutateAsync({
        identifier: value.trim(),
        type: adding,
        country: adding === "PHONE" ? country : undefined,
      });
      if (result.success && result.token) {
        setChallengeToken(result.token);
        cooldown.start(RESEND_COOLDOWN_SEC);
      }
    } catch {
    }
  };

  const submitOtp = async () => {
    if (!challengeToken) return;
    try {
      const result = await confirm.mutateAsync({ token: challengeToken, otp });
      if (result.success) {
        reset();
        router.refresh();
      }
    } catch {
    }
  };

  const resendCode = async () => {
    if (!challengeToken) return;
    try {
      const result = await resend.mutateAsync(challengeToken);
      if (result.success && result.token) {
        setChallengeToken(result.token);
        setOtp("");
        cooldown.start(RESEND_COOLDOWN_SEC);
      }
    } catch {
    }
  };

  const failure = add.error ?? confirm.error ?? resend.error;
  const busy = add.isPending || confirm.isPending || resend.isPending;

  const rows = [
    {
      type: "PHONE" as const,
      icon: Phone,
      label: t("phone"),
      value: user.phone,
      verified: user.phoneVerified,
    },
    {
      type: "EMAIL" as const,
      icon: Mail,
      label: t("email"),
      value: user.email,
      verified: user.emailVerified,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <UserRound className="size-4.5 text-primary" strokeWidth={1.8} />
          {t("contactTitle")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{t("contactSubtitle")}</p>
      </CardHeader>

      <CardContent className="space-y-3">
        {rows.map((row) => {
          const Icon = row.icon;
          const isAdding = adding === row.type;

          return (
            <div
              key={row.type}
              className={cn(
                "rounded-lg border border-border p-3 transition-colors",
                isAdding && "border-primary/40 bg-muted/30",
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className="size-5 shrink-0 text-muted-foreground" />

                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{row.label}</p>
                  {row.value ? (
                    <p className="truncate text-sm font-medium">
                      <LtrText numeric={row.type === "PHONE"}>{row.value}</LtrText>
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground/70">{t("notSet")}</p>
                  )}
                </div>

                {row.value ? (
                  <Badge
                    variant={row.verified ? "success" : "warning"}
                    size="lg"
                    bordered
                  >
                    {row.verified ? <BadgeCheck /> : <ShieldAlert />}
                    {row.verified ? t("verified") : t("unverified")}
                  </Badge>
                ) : isAdding ? (
                  <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
                    {t("cancel")}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startAdding(row.type)}
                  >
                    <Plus className="size-3.5" />
                    {t("add")}
                  </Button>
                )}
              </div>

              {isAdding && (
                <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
                  {!challengeToken ? (
                    <>
                      <IdentifierField
                        lockType
                        autoFocus
                        type={row.type}
                        onTypeChange={() => {}}
                        value={value}
                        onValueChange={setValue}
                        country={country}
                        onCountryChange={setCountry}
                        disabled={busy}
                      />
                      <Button
                        size="sm"
                        onClick={submitIdentifier}
                        disabled={busy || value.trim().length === 0}
                      >
                        {add.isPending && <Spinner className="size-3.5" />}
                        {t("sendCode")}
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor={`otp-${row.type}`}>{t("otpLabel")}</Label>
                        <Input
                          id={`otp-${row.type}`}
                          dir="ltr"
                          autoFocus
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={5}
                          value={otp}
                          onChange={(event) => setOtp(event.target.value)}
                          disabled={confirm.isPending}
                          className="h-12 max-w-40 text-center text-lg tracking-[0.4em] tabular-nums"
                        />
                        <p className="text-xs text-muted-foreground">
                          {t("otpSentTo")} <LtrText>{value}</LtrText>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={submitOtp}
                          disabled={busy || otp.length !== 5}
                        >
                          {confirm.isPending && <Spinner className="size-3.5" />}
                          {t("confirm")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={resendCode}
                          disabled={busy || cooldown.isBlocked}
                        >
                          {cooldown.isBlocked
                            ? t("resendIn", { time: cooldown.label })
                            : t("resend")}
                        </Button>
                      </div>
                    </>
                  )}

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
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
