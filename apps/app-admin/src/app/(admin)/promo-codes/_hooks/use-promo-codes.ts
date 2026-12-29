"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import type { EnumKey, PromoDiscountKind } from "@academyos/enums";

export { PROMO_CODE_PATTERN, PROMO_MAX_PERCENT } from "@academyos/constants";

const FIELDS = `_id code description kind value plans periods maxUses usedCount startsAt endsAt active state locked createdAt`;

const PROMO_CODES = `
  query PromoCodes($input: AdminFindPromoCodesInput) {
    promoCodes(input: $input) {
      data { ${FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

const SAVE_PROMO_CODE = `mutation SavePromoCode($input: AdminSavePromoCodeInput!) { savePromoCode(input: $input) { success message promoCode { ${FIELDS} } } }`;
const SET_PROMO_CODE_ACTIVE = `mutation SetPromoCodeActive($input: AdminSetPromoCodeActiveInput!) { setPromoCodeActive(input: $input) { success message promoCode { _id active state } } }`;
const DELETE_PROMO_CODE = `mutation DeletePromoCode($id: ID!) { deletePromoCode(id: $id) { success message } }`;

export const PROMO_STATES = ["ACTIVE", "SCHEDULED", "EXPIRED", "EXHAUSTED", "INACTIVE"] as const;
export type PromoState = (typeof PROMO_STATES)[number];
export type PromoKind = EnumKey<typeof PromoDiscountKind>;
export const PROMO_PERIODS = ["MONTHLY", "QUARTERLY", "YEARLY"] as const;
export type PromoPeriod = (typeof PROMO_PERIODS)[number];

export type PromoCode = {
  _id: string;
  code: string;
  description: string;
  kind: PromoKind;
  value: number;
  plans: string[];
  periods: PromoPeriod[];
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  state: PromoState;
  locked: boolean;
  createdAt: string | null;
};

export type PromoCodeInput = {
  id?: string;
  code: string;
  description: string;
  kind: PromoKind;
  value: number;
  plans: string[];
  periods: PromoPeriod[];
  maxUses: number | null;
  startsAt: string | null;
  endsAt: string | null;
};

type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const PROMO_CODES_PAGE_SIZE = 20;

export function usePromoCodes(page: number, state: PromoState | null, search: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["promo-codes", "list", page, state, search],
    queryFn: () =>
      fetchQuery<{ promoCodes: { data: PromoCode[]; pagination: Pagination } }>({
        query: PROMO_CODES,
        variables: { input: { page, limit: PROMO_CODES_PAGE_SIZE, state: state ?? undefined, search: search || undefined } },
      }).then((data) => data.promoCodes),
    placeholderData: (previous) => previous,
  });
}

export function usePromoCodeActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["promo-codes"] });
  return {
    save: useMutation({ mutationFn: (input: PromoCodeInput) => fetchQuery({ query: SAVE_PROMO_CODE, variables: { input } }), onSuccess }),
    setActive: useMutation({ mutationFn: (input: { id: string; active: boolean }) => fetchQuery({ query: SET_PROMO_CODE_ACTIVE, variables: { input } }), onSuccess }),
    remove: useMutation({ mutationFn: (id: string) => fetchQuery({ query: DELETE_PROMO_CODE, variables: { id } }), onSuccess }),
  };
}
