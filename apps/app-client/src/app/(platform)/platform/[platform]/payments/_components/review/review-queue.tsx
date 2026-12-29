"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";
import { IconCheck, IconChecks, IconLock, IconX } from "@easy-edu/icons";

import { Alert, AlertDescription, AlertTitle } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import type { Order } from "@/lib/types/commerce";

import { useOrderActions, usePlatformOrders } from "../../_hooks/use-orders";
import { ProofCard } from "../orders/order-sheet";
import { ProviderMark } from "../provider-mark";
import { RejectDialog } from "./reject-dialog";

export function ReviewQueue() {
  const t = useTranslations("payments.review");
  const { can } = usePlatform();
  const reviewer = can("PLATFORM_PAYMENTS_REVIEW");
  const queue = usePlatformOrders({ status: "AWAITING_REVIEW", limit: 50 });
  const { approve, reject } = useOrderActions();
  const [rejecting, setRejecting] = useState<Order | null>(null);

  if (queue.isPending) {
    return (
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Skeleton key={index} className="h-64 rounded-xl" />
        ))}
      </div>
    );
  }

  if (queue.error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => queue.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const rows = queue.data?.data ?? [];

  if (!rows.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <IconChecks className="size-9 text-icon" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{t("emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!reviewer && (
        <Alert>
          <IconLock />
          <AlertTitle>{t("readOnlyTitle")}</AlertTitle>
          <AlertDescription>{t("readOnlyHint")}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {rows.map((order) => (
          <ReviewCard
            key={order._id}
            order={order}
            reviewer={reviewer}
            approving={approve.isPending && approve.variables === order._id}
            onApprove={() => approve.mutate(order._id)}
            onReject={() => setRejecting(order)}
          />
        ))}
      </div>

      {approve.error && <p className="text-sm text-destructive">{approve.error.message}</p>}

      <RejectDialog
        open={Boolean(rejecting)}
        code={rejecting?.code}
        pending={reject.isPending}
        error={reject.error?.message}
        onClose={() => setRejecting(null)}
        onSubmit={(reason) =>
          rejecting && reject.mutate({ order: rejecting._id, reason }, { onSuccess: () => setRejecting(null) })
        }
      />
    </div>
  );
}

function ReviewCard({
  order,
  reviewer,
  approving,
  onApprove,
  onReject,
}: {
  order: Order;
  reviewer: boolean;
  approving: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const t = useTranslations("payments.review");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const money = useMoneyFormat();
  const waitingSince = order.proof?.createdAt ?? order.createdAt;

  return (
    <article className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <header className="flex items-start gap-3">
        <ProviderMark color={order.method.brandColor} mark={order.method.brandMark} logo={order.method.logo} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate font-medium">{order.student?.name ?? "—"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {order.snapshot.title}
            {order.snapshot.courseTitle ? ` · ${order.snapshot.courseTitle}` : ""}
          </p>
        </div>
        <div className="space-y-0.5 text-end">
          <p className="font-semibold tabular-nums">{money(order.snapshot.amountMinor, order.snapshot.currency)}</p>
          <p dir="ltr" className="font-mono text-xs text-muted-foreground">
            {order.code}
          </p>
        </div>
      </header>

      {order.proof && <ProofCard proof={order.proof} order={order} />}

      <footer className="mt-auto flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {t("waiting", { time: format.relativeTime(notAfter(waitingSince, now), now) })}
          {order.student?.phone && (
            <>
              {" · "}
              <span dir="ltr">{order.student.phone}</span>
            </>
          )}
        </span>
        {reviewer && (
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" onClick={onReject}>
              <IconX data-icon="inline-start" />
              {t("reject")}
            </Button>
            <Button size="sm" className="bg-success text-white hover:bg-success/90" disabled={approving} onClick={onApprove}>
              {approving ? <Spinner data-icon="inline-start" /> : <IconCheck data-icon="inline-start" />}
              {t("approve")}
            </Button>
          </div>
        )}
      </footer>
    </article>
  );
}
