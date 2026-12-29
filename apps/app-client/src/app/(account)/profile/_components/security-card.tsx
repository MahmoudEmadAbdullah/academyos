"use client";

import { useState } from "react";
import {
  IconDevices as MonitorSmartphone,
  IconShieldCheck as ShieldCheck,
  IconLogout as LogOut,
  IconAlertCircle as AlertCircle,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@academyos/frontend-shared/components/ui/card";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useLogoutAll } from "../_hooks/use-logout-all";
import { ApiError } from "@/lib/apis/graphql-client";
import { authMessageFor } from "@/lib/utils/auth-errors";

import { ChangePasswordForm } from "./change-password-form";

export function SecurityCard() {
  const t = useTranslations("profile");
  const [confirming, setConfirming] = useState(false);
  const logoutAll = useLogoutAll();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="size-4.5 text-primary" strokeWidth={1.8} />
          {t("securityTitle")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{t("securitySubtitle")}</p>
      </CardHeader>

      <CardContent className="space-y-3">
        <ChangePasswordForm />

        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
          <MonitorSmartphone className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t("logoutAllTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("logoutAllHint")}</p>
          </div>

          {confirming ? (
            <div className="flex items-center gap-2">
              <Button
                variant="destructive"
                size="sm"
                disabled={logoutAll.isPending}
                onClick={() => logoutAll.mutate()}
              >
                {logoutAll.isPending ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <LogOut className="size-3.5" />
                )}
                {t("logoutAllConfirm")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={logoutAll.isPending}
                onClick={() => setConfirming(false)}
              >
                {t("cancel")}
              </Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
              {t("logoutAllAction")}
            </Button>
          )}
        </div>

        {logoutAll.isError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {logoutAll.error instanceof ApiError
                ? authMessageFor(logoutAll.error.code)
                : authMessageFor("UNKNOWN")}
            </AlertDescription>
          </Alert>
        )}

        <p className="text-xs text-muted-foreground">{t("devicesMissing")}</p>
      </CardContent>
    </Card>
  );
}
