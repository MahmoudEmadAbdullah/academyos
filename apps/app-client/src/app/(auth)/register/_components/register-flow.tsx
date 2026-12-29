"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { OtpStep } from "../../_components/otp-step";
import { StepIndicator } from "../../_components/step-indicator";
import { LOGIN_ROUTE } from "@/lib/constants/auth.constant";
import type { IdentifierType } from "@/lib/types/auth";
import { useFetch } from "@/hooks/core/use-fetch";
import { REFERRAL_PARAM, normalizeReferralCode, rememberReferral } from "@/lib/utils/referral";

import TRACK_AFFILIATE_CLICK from "../_graphql/track-affiliate-click";

import { IdentifierStep, type IdentifierResult } from "./identifier-step";
import { ProfileStep } from "./profile-step";


type FlowState =
  | { step: "identifier"; defaults?: Partial<IdentifierResult> }
  | { step: "otp"; identity: IdentifierResult }
  | { step: "profile"; identity: IdentifierResult; verifiedToken: string };

export function RegisterFlow() {
  const t = useTranslations("auth");
  const [state, setState] = useState<FlowState>({ step: "identifier" });
  const fetchQuery = useFetch();

  useEffect(() => {
    const code = normalizeReferralCode(new URLSearchParams(window.location.search).get(REFERRAL_PARAM));
    if (!code) return;
    rememberReferral(code);
    fetchQuery({ query: TRACK_AFFILIATE_CLICK, variables: { code }, anonymous: true }).catch(() => undefined);
  }, [fetchQuery]);

  const steps = [t("stepIdentifier"), t("stepOtp"), t("stepProfile")];
  const currentIndex = ["identifier", "otp", "profile"].indexOf(state.step);

  return (
    <div className="space-y-7">
      <header className="space-y-4">
        <StepIndicator steps={steps} current={currentIndex} />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {state.step === "profile" ? t("profileTitle") : t("registerTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {state.step === "identifier" && t("registerSubtitle")}
            {state.step === "otp" && t("otpSubtitle")}
            {state.step === "profile" && t("profileSubtitle")}
          </p>
        </div>
      </header>

      {state.step === "identifier" && (
        <IdentifierStep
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
            setState({ step: "profile", identity: state.identity, verifiedToken })
          }
          onBack={() =>
            setState({ step: "identifier", defaults: state.identity })
          }
        />
      )}

      {state.step === "profile" && (
        <ProfileStep
          verifiedToken={state.verifiedToken}
          onExpired={() =>
            setState({ step: "identifier", defaults: state.identity })
          }
        />
      )}

      <p className="text-center text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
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
