"use client";

import { useTranslations } from "next-intl";

import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import type { PaymentInstallation, PaymentProviderKind } from "@/lib/types/commerce";

export function installationState(installation: PaymentInstallation, kind: PaymentProviderKind) {
  if (!installation.configured) return "incomplete" as const;
  if (kind === "GATEWAY" && installation.lastTestOk === false) return "testFailed" as const;
  if (kind === "GATEWAY" && installation.lastTestOk === null && !installation.enabled) return "untested" as const;
  return installation.enabled ? ("live" as const) : ("off" as const);
}

const TONE = {
  incomplete: "warning",
  testFailed: "destructive",
  untested: "warning",
  live: "success",
  off: "muted",
} as const;

export function InstallationStatus({ installation, kind }: { installation: PaymentInstallation; kind: PaymentProviderKind }) {
  const t = useTranslations("payments.methods.state");
  const state = installationState(installation, kind);

  return (
    <Badge variant={TONE[state]}>
      <BadgeDot />
      {t(state)}
    </Badge>
  );
}
