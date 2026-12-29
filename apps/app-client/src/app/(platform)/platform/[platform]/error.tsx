"use client";

import { IconAlertCircle as AlertCircle } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";

export default function PlatformError({ reset }: { reset: () => void }) {
  const t = useTranslations("common");

  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <Alert variant="destructive" className="text-start">
        <AlertCircle />
        <AlertDescription>{t("unexpectedError")}</AlertDescription>
      </Alert>
      <Button onClick={reset}>{t("retry")}</Button>
    </div>
  );
}
