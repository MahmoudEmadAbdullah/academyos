"use client";

import { useTranslations } from "next-intl";

import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import type { OrderStatus } from "@/lib/types/commerce";

const TONE: Record<OrderStatus, "success" | "warning" | "destructive" | "muted" | "default"> = {
  PAID: "success",
  AWAITING_REVIEW: "warning",
  PENDING: "default",
  REJECTED: "destructive",
  FAILED: "destructive",
  EXPIRED: "muted",
  REFUNDED: "muted",
};

export function OrderStatusBadge({ status, size = "lg" }: { status: OrderStatus; size?: "default" | "lg" }) {
  const t = useTranslations("payments.status");

  return (
    <Badge size={size} variant={TONE[status]}>
      <BadgeDot />
      {t(status)}
    </Badge>
  );
}
