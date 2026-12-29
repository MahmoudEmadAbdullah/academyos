"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertTriangle, IconArrowBackUp, IconCheck, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Separator } from "@academyos/frontend-shared/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import type { ManualProof, Order } from "@/lib/types/commerce";

import { useOrderActions, usePlatformOrder } from "../../_hooks/use-orders";
import { OrderStatusBadge } from "../order-status-badge";
import { ProviderMark } from "../provider-mark";
import { RejectDialog } from "../review/reject-dialog";

export function OrderSheet({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const locale = useLocale();

  return (
    <Sheet open={Boolean(orderId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full gap-0 overflow-y-auto sm:max-w-md!">
        {orderId && <OrderDetails orderId={orderId} />}
      </SheetContent>
    </Sheet>
  );
}

function OrderDetails({ orderId }: { orderId: string }) {
  const t = useTranslations("payments.orders");
  const tReview = useTranslations("payments.review");
  const tEvents = useTranslations("payments.events");
  const date = useDateFormat();
  const money = useMoneyFormat();
  const confirm = useConfirm();
  const { can } = usePlatform();
  const reviewer = can("PLATFORM_PAYMENTS_REVIEW");
  const query = usePlatformOrder(orderId);
  const { approve, reject, refund } = useOrderActions();
  const [rejecting, setRejecting] = useState(false);

  if (query.isPending) {
    return (
      <div className="space-y-4 p-5">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (query.error || !query.data) {
    return (
      <div className="flex flex-col items-center gap-3 p-10 text-center">
        <SheetTitle className="sr-only">{t("details")}</SheetTitle>
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const { order, proofs, events } = query.data;
  const { snapshot } = order;

  const doRefund = async () => {
    const ok = await confirm({
      title: t("refundTitle", { code: order.code }),
      description: t("refundHint"),
      confirmLabel: t("refund"),
      destructive: true,
    });
    if (ok) refund.mutate({ order: order._id, reason: null });
  };

  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-start justify-between gap-3 pe-8">
          <div className="min-w-0 space-y-1">
            <SheetTitle className="text-lg">{snapshot.title}</SheetTitle>
            <SheetDescription className="flex items-center gap-1">
              <code dir="ltr" className="font-mono">{order.code}</code>
              <CopyButton value={order.code} className="p-1" />
            </SheetDescription>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-3xl font-semibold tabular-nums">{money(snapshot.amountMinor, snapshot.currency)}</p>
      </SheetHeader>

      <div className="flex-1 space-y-6 p-5">
        {order.rejectionReason && order.status === "REJECTED" && (
          <Alert variant="destructive">
            <IconX />
            <AlertDescription>{order.rejectionReason}</AlertDescription>
          </Alert>
        )}

        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
          <Term label={t("student")}>
            <p className="font-medium">{order.student?.name ?? "—"}</p>
            {order.student?.phone && <p dir="ltr" className="text-xs text-muted-foreground rtl:text-end">{order.student.phone}</p>}
            {order.student?.email && <p className="text-xs text-muted-foreground">{order.student.email}</p>}
          </Term>
          <Term label={t("covers")}>
            {snapshot.scope === "ALL"
              ? t("allCourses")
              : snapshot.scope === "BUNDLE"
                ? snapshot.courseTitles.join(" · ") || "—"
                : (snapshot.courseTitle ?? "—")}
          </Term>
          <Term label={t("duration")}>
            {snapshot.durationDays ? t("days", { count: snapshot.durationDays }) : t("lifetime")}
          </Term>
          <Term label={t("colMethod")}>
            <span className="inline-flex items-center gap-2">
              <ProviderMark color={order.method.brandColor} mark={order.method.brandMark} logo={order.method.logo} size="sm" />
              {order.method.name}
            </span>
          </Term>
          <Term label={t("colDate")}>{date.long(order.createdAt)}</Term>
          {order.paidAt && <Term label={t("paidAt")}>{date.long(order.paidAt)}</Term>}
        </dl>

        {proofs.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">{t("proofs")}</h3>
            {proofs.map((proof) => (
              <ProofCard key={proof._id} proof={proof} order={order} />
            ))}
          </section>
        )}

        <Separator />

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("timeline")}</h3>
          <ol className="relative space-y-4 border-s ps-5">
            {[...events].reverse().map((event, index) => (
              <li key={`${event.at}-${index}`} className="relative">
                <span className="absolute -start-[1.6rem] top-1 size-2.5 rounded-full border-2 border-background bg-primary" />
                <p className="text-sm font-medium">{tEvents.has(event.kind) ? tEvents(event.kind) : event.kind}</p>
                {event.note && <p className="text-xs text-muted-foreground">{event.note}</p>}
                <p className="text-xs text-muted-foreground">{date.long(event.at)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {reviewer && (order.status === "AWAITING_REVIEW" || order.status === "PAID") && (
        <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
          {order.status === "AWAITING_REVIEW" ? (
            <>
              <Button variant="destructive" onClick={() => setRejecting(true)}>
                <IconX data-icon="inline-start" />
                {tReview("reject")}
              </Button>
              <Button
                className="bg-success text-white hover:bg-success/90"
                disabled={approve.isPending}
                onClick={() => approve.mutate(order._id)}
              >
                {approve.isPending ? <Spinner data-icon="inline-start" /> : <IconCheck data-icon="inline-start" />}
                {tReview("approve")}
              </Button>
            </>
          ) : (
            <Button variant="outline" disabled={refund.isPending} onClick={doRefund}>
              {refund.isPending ? <Spinner data-icon="inline-start" /> : <IconArrowBackUp data-icon="inline-start" />}
              {t("refund")}
            </Button>
          )}
          {(approve.error || refund.error) && (
            <p className="me-auto self-center text-sm text-destructive">{(approve.error ?? refund.error)?.message}</p>
          )}
        </SheetFooter>
      )}

      <RejectDialog
        open={rejecting}
        code={order.code}
        pending={reject.isPending}
        error={reject.error?.message}
        onClose={() => setRejecting(false)}
        onSubmit={(reason) => reject.mutate({ order: order._id, reason }, { onSuccess: () => setRejecting(false) })}
      />
    </>
  );
}

function Term({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

export function ProofCard({ proof, order }: { proof: ManualProof; order: Order }) {
  const t = useTranslations("payments.review");
  const date = useDateFormat();
  const money = useMoneyFormat();
  const mismatch = proof.amountMinor !== null && proof.amountMinor !== order.snapshot.amountMinor;

  return (
    <div
      className={cn(
        "space-y-2.5 rounded-xl border p-3.5 text-sm",
        proof.status === "REJECTED" && "opacity-60",
        proof.status === "PENDING" && "border-warning/40 bg-warning/[0.04]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{date.long(proof.createdAt)}</span>
        <span className="text-xs font-medium">{t(`proofStatus.${proof.status}`)}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Value label={t("sender")} value={proof.senderNumber} ltr copy />
        {proof.reference && <Value label={t("reference")} value={proof.reference} ltr copy />}
        {proof.amountMinor !== null && (
          <Value label={t("transferred")} value={money(proof.amountMinor, order.snapshot.currency)} />
        )}
      </div>
      {mismatch && (
        <p className="flex items-center gap-1.5 text-xs text-warning">
          <IconAlertTriangle className="size-3.5" />
          {t("mismatch", { expected: money(order.snapshot.amountMinor, order.snapshot.currency) })}
        </p>
      )}
      {proof.note && <p className="rounded-lg bg-muted/50 p-2 text-xs" dir="auto">{proof.note}</p>}
      <ProofReceipt url={proof.receiptUrl} />
    </div>
  );
}

function ProofReceipt({ url }: { url: string | null }) {
  const t = useTranslations("payments.review");
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!url) return <p className="text-xs text-muted-foreground">{t("noReceipt")}</p>;
  if (failedUrl === url) return <p className="text-xs text-warning">{t("receiptExpired")}</p>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-lg border bg-background p-2 transition-colors hover:border-primary/50"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={t("receiptAlt")}
        className="size-16 shrink-0 rounded-md object-cover"
        onError={() => setFailedUrl(url)}
      />
      <span className="min-w-0 space-y-0.5">
        <span className="block text-sm font-medium">{t("receipt")}</span>
        <span className="block text-xs text-muted-foreground group-hover:text-primary">{t("receiptOpen")}</span>
      </span>
    </a>
  );
}

function Value({ label, value, ltr, copy }: { label: string; value: string; ltr?: boolean; copy?: boolean }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex items-center gap-1">
        <p dir={ltr ? "ltr" : undefined} className={cn("truncate font-medium", ltr && "font-mono text-[13px]")}>
          {value}
        </p>
        {copy && <CopyButton value={value} className="p-1" />}
      </div>
    </div>
  );
}
