"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { Coupon, CouponKind } from "@/lib/types/commerce";

import PLATFORM_COUPONS from "../_graphql/queries/platform-coupons";
import SAVE_COUPON from "../_graphql/mutations/save-coupon";
import DELETE_COUPON from "../_graphql/mutations/delete-coupon";

export type SaveCouponInput = {
  coupon?: string;
  code: string;
  kind: CouponKind;
  value: number;
  offers: string[];
  maxUses: number | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
};

export function useCoupons() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-coupons", subdomain],
    queryFn: () =>
      fetchQuery<{ platformCoupons: { coupons: Coupon[]; currency: string | null } }>({ query: PLATFORM_COUPONS }).then(
        (data) => data.platformCoupons,
      ),
  });
}

export function useCouponActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["platform-coupons", subdomain] });

  return {
    save: useMutation({
      mutationFn: (input: SaveCouponInput) => fetchQuery({ query: SAVE_COUPON, variables: { input } }),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (coupon: string) => fetchQuery({ query: DELETE_COUPON, variables: { coupon } }),
      onSuccess,
    }),
  };
}
