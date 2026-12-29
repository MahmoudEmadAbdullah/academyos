"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertCircle, IconCircleCheck, IconExternalLink, IconPhotoOff } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { IconBadge } from "@/components/custom/icon-badge";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type TopUpRequest, useReviewTopUp } from "../_hooks/use-top-ups";

export function ReviewDialog({
  request,
  currency,
  onClose,
}: {
  request: TopUpRequest | null;
  currency: string;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(request)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] max-w-3xl overflow-y-auto">
        {request && <ReviewBody key={request._id} request={request} currency={currency} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ReviewBody({ request, currency, onClose }: { request: TopUpRequest; currency: string; onClose: () => void }) {
  const t = useTranslations("topUps");
  const locale = useLocale();
  const date = useDateFormat();
  const money = useMoneyFormat();
  const { can } = useAdmin();
  const review = useReviewTopUp();

  const [amount, setAmount] = useState(String(request.amountMinor / 100));
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const pending = request.status === "AWAITING_REVIEW";
  const canDecide = pending && can("BILLING_WRITE");
  const approvedMinor = toMinor(amount);
  const method = locale === "en" ? request.methodLabel.en || request.methodLabel.ar : request.methodLabel.ar;

  if (review.isSuccess) {
    const result = review.data;
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <IconCircleCheck className="size-9 text-success" aria-hidden="true" />
        <DialogTitle className="text-lg font-semibold">{result.message}</DialogTitle>
        {result.balanceMinor !== null && (
          <DialogDescription>{t("done.balance", { amount: money(result.balanceMinor, currency) })}</DialogDescription>
        )}
        {result.subscribed && <p className="text-sm text-success">{t("done.subscribed")}</p>}
        {result.subscribeError && (
          <Alert variant="destructive" className="max-w-md text-start">
            <IconAlertCircle />
            <AlertDescription>{t("done.subscribeFailed", { reason: result.subscribeError })}</AlertDescription>
          </Alert>
        )}
        <Button className="mt-2" onClick={onClose}>
          {t("close")}
        </Button>
      </div>
    );
  }

  const rows: [string, React.ReactNode][] = [
    [t("field.user"), request.user?.name ?? "—"],
    [t("field.contact"), <LtrText key="c" numeric={!request.user?.email}>{request.user?.email ?? request.user?.phone ?? "—"}</LtrText>],
    [t("field.amount"), <span key="a" className="font-semibold tabular-nums">{money(request.amountMinor, currency)}</span>],
    [t("field.method"), <span key="m">{method} · <LtrText numeric>{request.methodNumber}</LtrText></span>],
    [t("field.sender"), <LtrText key="s" numeric>{request.senderNumber}</LtrText>],
    [t("field.reference"), request.reference ? <LtrText key="r" numeric>{request.reference}</LtrText> : "—"],
    [t("field.purpose"), request.purpose === "SUBSCRIPTION" ? t("purpose.SUBSCRIPTION", { plan: request.planKey ?? "" }) : t("purpose.WALLET")],
    ...(request.promoCode
      ? ([
          [
            t("field.promo"),
            <span key="p" className="font-medium text-success">
              <LtrText>{request.promoCode}</LtrText> · − {money(request.promoDiscountMinor ?? 0, currency)}
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    [t("field.date"), date.long(request.createdAt, "—")],
  ];

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          {t("reviewTitle")}
          <Badge variant={STATUS_BADGE[request.status]}>{t(`status.${request.status}`)}</Badge>
        </DialogTitle>
        <DialogDescription>{canDecide ? t("reviewHint") : t("detailsHint")}</DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <div className="grid min-h-64 place-items-center overflow-hidden rounded-2xl border bg-muted/40">
            {request.proofUrl && !imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={request.proofUrl}
                alt={t("proofAlt")}
                className="max-h-[60svh] w-full object-contain"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="flex flex-col items-center gap-3 py-14 text-center">
                <IconBadge icon={IconPhotoOff} size="lg" />
                <p className="max-w-56 text-sm text-muted-foreground">{t("noProof")}</p>
              </div>
            )}
          </div>
          {request.proofUrl && (
            <a
              href={request.proofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <IconExternalLink className="size-4" aria-hidden="true" />
              {t("openProof")}
            </a>
          )}
        </div>

        <div className="space-y-4">
          <dl className="divide-y rounded-2xl border bg-card text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 truncate text-end">{value}</dd>
              </div>
            ))}
          </dl>

          {request.status === "REJECTED" && request.rejectReason && (
            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{t("rejectedBecause", { reason: request.rejectReason })}</p>
          )}
          {request.status === "APPROVED" && request.approvedMinor !== null && (
            <p className="rounded-xl bg-success/10 p-3 text-sm text-success">
              {t("approvedWith", { amount: money(request.approvedMinor, currency), date: date.long(request.reviewedAt, "") })}
            </p>
          )}

          {canDecide &&
            (rejecting ? (
              <Field>
                <FieldLabel htmlFor="reject-reason">{t("rejectReason")}</FieldLabel>
                <Textarea
                  id="reject-reason"
                  rows={3}
                  value={reason}
                  maxLength={300}
                  placeholder={t("rejectReasonPlaceholder")}
                  onChange={(event) => setReason(event.target.value)}
                />
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="approved-amount">{t("approvedAmount", { currency })}</FieldLabel>
                <Input
                  id="approved-amount"
                  inputMode="decimal"
                  dir="ltr"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <p className="text-xs text-muted-foreground">{t("approvedAmountHint")}</p>
              </Field>
            ))}

          {review.error && (
            <Alert variant="destructive">
              <IconAlertCircle />
              <AlertDescription>{review.error.message}</AlertDescription>
            </Alert>
          )}
        </div>
      </div>

      <DialogFooter>
        {!canDecide ? (
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
        ) : rejecting ? (
          <>
            <Button variant="outline" disabled={review.isPending} onClick={() => setRejecting(false)}>
              {t("back")}
            </Button>
            <Button
              variant="destructive"
              disabled={review.isPending || reason.trim().length < 3}
              onClick={() => review.mutate({ request: request._id, approve: false, rejectReason: reason.trim() })}
            >
              {review.isPending && <Spinner />}
              {t("confirmReject")}
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" disabled={review.isPending} onClick={() => setRejecting(true)}>
              {t("reject")}
            </Button>
            <Button
              disabled={review.isPending || !approvedMinor}
              onClick={() => approvedMinor && review.mutate({ request: request._id, approve: true, approvedMinor })}
            >
              {review.isPending && <Spinner />}
              {approvedMinor ? t("approveAmount", { amount: money(approvedMinor, currency) }) : t("approve")}
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}

const STATUS_BADGE = { AWAITING_REVIEW: "warning", APPROVED: "success", REJECTED: "destructive", CANCELLED: "muted" } as const;
