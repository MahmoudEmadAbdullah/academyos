"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PageInfo } from "@/components/custom/data-table";
import type { ManualProof, Order, OrderEvent, OrderStatus } from "@/lib/types/commerce";

import PLATFORM_ORDERS from "../_graphql/queries/platform-orders";
import PLATFORM_ORDER from "../_graphql/queries/platform-order";
import APPROVE_ORDER from "../_graphql/mutations/approve-order";
import REJECT_ORDER from "../_graphql/mutations/reject-order";
import REFUND_ORDER from "../_graphql/mutations/refund-order";

export type OrdersParams = { status?: OrderStatus; search?: string; page?: number; limit?: number };

export function usePlatformOrders(params: OrdersParams) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-orders", subdomain, params.status, params.search, params.page, params.limit],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ platformOrders: { data: Order[]; pagination: PageInfo } }>({
        query: PLATFORM_ORDERS,
        variables: { input: { ...params, search: params.search || undefined } },
      }).then((data) => data.platformOrders),
  });
}

export function usePlatformOrder(orderId: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-order", subdomain, orderId],
    enabled: Boolean(orderId),
    queryFn: () =>
      fetchQuery<{ platformOrder: { order: Order; proofs: ManualProof[]; events: OrderEvent[] } }>({
        query: PLATFORM_ORDER,
        variables: { order: orderId },
      }).then((data) => data.platformOrder),
  });
}

export function useOrderActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  const onSuccess = () =>
    Promise.all(
      ["platform-orders", "platform-order", "orders-summary"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key, subdomain] }),
      ),
    );

  return {
    approve: useMutation({
      mutationFn: (order: string) => fetchQuery({ query: APPROVE_ORDER, variables: { order } }),
      onSuccess,
    }),
    reject: useMutation({
      mutationFn: ({ order, reason }: { order: string; reason: string }) =>
        fetchQuery({ query: REJECT_ORDER, variables: { order, reason } }),
      onSuccess,
    }),
    refund: useMutation({
      mutationFn: ({ order, reason }: { order: string; reason: string | null }) =>
        fetchQuery({ query: REFUND_ORDER, variables: { order, reason } }),
      onSuccess,
    }),
  };
}
