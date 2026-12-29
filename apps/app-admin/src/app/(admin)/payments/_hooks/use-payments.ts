"use client";

import { useQuery } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import { BILLING_PAYMENTS } from "../_graphql/payments";
import type {
  EnumKey,
  PaymentMethod as PaymentMethodEnum,
  PaymentPurpose,
  PaymentSource as PaymentSourceEnum,
  PaymentStatus as PaymentStatusEnum,
  SubscriptionPeriod,
} from "@academyos/enums";

export type PaymentSource = EnumKey<typeof PaymentSourceEnum>;
export const PAYMENT_SOURCES: PaymentSource[] = ["GATEWAY", "TRANSFER", "ADMIN"];
export type PaymentStatus = EnumKey<typeof PaymentStatusEnum>;
export type PaymentMethod = EnumKey<typeof PaymentMethodEnum>;

export type PaymentRow = {
  _id: string;
  source: PaymentSource;
  purpose: EnumKey<typeof PaymentPurpose>;
  packName: { ar: string; en: string } | null;
  status: PaymentStatus;
  method: PaymentMethod | null;
  provider: "PAYMOB" | null;
  amountMinor: number;
  feeMinor: number;
  totalMinor: number;
  currency: string;
  planKey: string | null;
  period: EnumKey<typeof SubscriptionPeriod> | null;
  promoCode: string | null;
  subscription: string | null;
  topUpRequest: string | null;
  reason: string | null;
  providerTransactionId: string | null;
  failureReason: string | null;
  fulfillmentError: string | null;
  paidAt: string | null;
  fulfilledAt: string | null;
  createdAt: string;
  user: { _id: string; fullname: string; email: string | null; phone: string | null } | null;
  platform: { _id: string; name: string; subdomain: string } | null;
  actor: { _id: string; fullname: string } | null;
};

export type PaymentFilter = PaymentSource | "attention";

type Totals = { paidMinor: number; feesMinor: number; attention: number };
type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const PAYMENTS_PAGE_SIZE = 20;

export function usePayments(page: number, filter: PaymentFilter | null) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["payments", "list", page, filter],
    queryFn: () =>
      fetchQuery<{ billingPayments: { data: PaymentRow[]; totals: Totals; pagination: Pagination } }>({
        query: BILLING_PAYMENTS,
        variables: {
          input: {
            page,
            limit: PAYMENTS_PAGE_SIZE,
            source: filter && filter !== "attention" ? filter : undefined,
            attention: filter === "attention" ? true : undefined,
          },
        },
      }).then((data) => data.billingPayments),
    placeholderData: (previous) => previous,
  });
}
