"use client";

import { useState } from "react";
import Link from "next/link";
import { IconCircleCheck as CheckCircle2 } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { OtpStep } from "../../_components/otp-step";
import { StepIndicator } from "../../_components/step-indicator";
import { LOGIN_ROUTE, RESET_STEPS } from "@/lib/constants/auth.constant";
import type { IdentifierType } from "@/lib/types/auth";

import {
  RecoverIdentifierStep,
  type RecoverIdentity,
} from "./recover-identifier-step";
import { NewPasswordStep } from "./new-password-step";

type FlowState =
  | { step: "identifier"; defaults?: Partial<RecoverIdentity> }
  | { step: "otp"; identity: RecoverIdentity }
  | { step: "password"; identity: RecoverIdentity; verifiedToken: string }
  | { step: "done"; revokedSessions: number };

export function RecoverFlow() {
  const t = useTranslations("auth");
  const [state, setState] = useState<FlowState>({ step: "identifier" });

  const steps = [t("stepIdentifier"), t("stepOtp"), t("stepPassword")];
  const currentIndex = RESET_STEPS.indexOf(
    state.step as (typeof RESET_STEPS)[number],
  );

  if (state.step === "done") {
    return (
      <div className="space-y-7 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 className="size-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("resetDoneTitle")}
          </h1>
          <p className="text-sm leading-7 text-muted-foreground">
            {state.revokedSessions > 0
              ? t("resetDoneRevoked", { count: state.revokedSessions })
              : t("resetDoneSubtitle")}
          </p>
        </div>
        <Button
          size="lg"
          className="h-11 w-full text-sm"
          render={<Link href={LOGIN_ROUTE} />}
        >
          {t("login")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header className="space-y-4">
        <StepIndicator steps={steps} current={currentIndex} />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("forgotTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {state.step === "identifier" && t("forgotSubtitle")}
            {state.step === "otp" && t("otpSubtitle")}
            {state.step === "password" && t("newPasswordSubtitle")}
          </p>
        </div>
      </header>

      {state.step === "identifier" && (
        <RecoverIdentifierStep
          defaults={
            state.defaults && {
              identifier: state.defaults.identifier,
              type: state.defaults.type as IdentifierType,
              country: state.defaults.country,
            }
          }
          onDone={(identity) => setState({ step: "otp", identity })}
        />
      )}

      {state.step === "otp" && (
        <OtpStep
          challengeToken={state.identity.token}
          identifier={state.identity.identifier}
          onTokenRefreshed={(token) =>
            setState({ step: "otp", identity: { ...state.identity, token } })
          }
          onDone={(verifiedToken) =>
            setState({
              step: "password",
              identity: state.identity,
              verifiedToken,
            })
          }
          onBack={() =>
            setState({ step: "identifier", defaults: state.identity })
          }
        />
      )}

      {state.step === "password" && (
        <NewPasswordStep
          verifiedToken={state.verifiedToken}
          onDone={(revokedSessions) => setState({ step: "done", revokedSessions })}
          onExpired={() =>
            setState({ step: "identifier", defaults: state.identity })
          }
        />
      )}

      <p className="text-center text-sm text-muted-foreground">
        {t("rememberedPassword")}{" "}
        <Link
          href={LOGIN_ROUTE}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t("login")}
        </Link>
      </p>
    </div>
  );
}
