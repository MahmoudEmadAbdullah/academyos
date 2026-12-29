"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertCircle, IconCircleCheck, IconClockHour4, IconX } from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { pick } from "@/hooks/billing/billing.types";
import { PAYMENT_WATCH_MS, useMyPayment } from "@/hooks/billing/use-billing";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

export function PaymentStatus({
  paymentId,
  openedElsewhere = false,
  onDismiss,
}: {
  paymentId: string;
  openedElsewhere?: boolean;
  onDismiss: () => void;
}) {
  const t = useTranslations("wallet.payment");
  const locale = useLocale();
  const money = useMoneyFormat();
  const query = useMyPayment(paymentId);
  const payment = query.data;
  const [since] = useState(() => Date.now());

  if (query.isPending) {
    return (
      <Alert>
        <Spinner />
        <AlertTitle>{t("checking")}</AlertTitle>
      </Alert>
    );
  }
  if (!payment) return null;

  const dismiss = (
    <Button size="icon-sm" variant="ghost" className="absolute end-2 top-2" onClick={onDismiss} aria-label={t("dismiss")}>
      <IconX />
    </Button>
  );

  if (payment.status === "PAID") {
    const issue = payment.fulfillmentError;
    return (
      <Alert variant={issue ? "warning" : "success"} className="relative pe-12">
        {issue ? <IconAlertCircle /> : <IconCircleCheck />}
        <AlertTitle>{t("paidTitle", { amount: money(payment.totalMinor, payment.currency) })}</AlertTitle>
        <AlertDescription>
          {!payment.settled
            ? t("finishing")
            : payment.subscribed
              ? t("paidSubscribed", { amount: money(payment.amountMinor, payment.currency) })
              : payment.packAdded && payment.pack
                ? t("paidPack", { name: pick(payment.pack.name, locale) })
                : (issue ?? t("paidWallet", { amount: money(payment.amountMinor, payment.currency) }))}
        </AlertDescription>
        {dismiss}
      </Alert>
    );
  }

  if (payment.status === "PENDING") {
    const waitedOut = !query.isFetching && query.dataUpdatedAt - since > PAYMENT_WATCH_MS - 30_000;
    const [title, hint] = waitedOut
      ? [t("stillPending"), t("stillPendingHint")]
      : openedElsewhere
        ? [t("awaiting"), t("awaitingHint")]
        : [t("confirming"), t("confirmingHint")];
    return (
      <Alert className="relative pe-12">
        {waitedOut ? <IconClockHour4 /> : <Spinner />}
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>
          <p>{hint}</p>
          {payment.checkoutUrl && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              nativeButton={false}
              render={<a href={payment.checkoutUrl} target="_blank" rel="noopener noreferrer" />}
            >
              {t("resume")}
            </Button>
          )}
        </AlertDescription>
        {dismiss}
      </Alert>
    );
  }

  return (
    <Alert variant="destructive" className="relative pe-12">
      <IconAlertCircle />
      <AlertTitle>{t("failedTitle")}</AlertTitle>
      <AlertDescription>{payment.failureReason ? t("failedBecause", { reason: payment.failureReason }) : t("failedHint")}</AlertDescription>
      {dismiss}
    </Alert>
  );
}
