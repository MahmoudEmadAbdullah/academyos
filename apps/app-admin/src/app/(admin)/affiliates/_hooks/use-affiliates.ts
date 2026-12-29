"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import AFFILIATE from "../_graphql/affiliate";
import AFFILIATE_PAYOUTS_QUEUE from "../_graphql/affiliate-payouts-queue";
import AFFILIATE_PROGRAM_SETTINGS from "../_graphql/affiliate-program-settings";
import AFFILIATE_REVIEWS from "../_graphql/affiliate-reviews";
import AFFILIATES from "../_graphql/affiliates";
import DECIDE_AFFILIATE_REFERRAL from "../_graphql/decide-affiliate-referral";
import MARK_AFFILIATE_PAYOUT_PAID from "../_graphql/mark-affiliate-payout-paid";
import REJECT_AFFILIATE_PAYOUT from "../_graphql/reject-affiliate-payout";
import REVERSE_AFFILIATE_COMMISSION from "../_graphql/reverse-affiliate-commission";
import SAVE_AFFILIATE_PROGRAM from "../_graphql/save-affiliate-program";
import SET_AFFILIATE_STATUS from "../_graphql/set-affiliate-status";
import UPDATE_AFFILIATE_TERMS from "../_graphql/update-affiliate-terms";
import type {
  AffiliateCommissionKind,
  AffiliateCommissionState,
  AffiliatePayoutKind,
  AffiliatePayoutMethod,
  AffiliateReferralFlag,
  AffiliateReferralReview,
  AffiliateReverseReason,
} from "@academyos/constants";
import type { EnumValue, InvitationKind } from "@academyos/enums";
import {
  AFFILIATE_PAYOUT_STATUSES as PAYOUT_STATUSES,
  AFFILIATE_STATUSES,
} from "@academyos/constants";

export { AFFILIATE_STATUSES, PAYOUT_STATUSES };

export type AffiliateStatus = (typeof AFFILIATE_STATUSES)[number];
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];
export type CommissionState = AffiliateCommissionState;
export type ReferralReview = AffiliateReferralReview;
export const AFFILIATE_LIMITS = { rateBpsMax: 5000, holdDaysMax: 90, cookieDaysMax: 90, reasonMin: 5, reasonMax: 300, referenceMax: 120 } as const;
export const AFFILIATES_PAGE_SIZE = 20;

export type Identity = { _id: string; fullname: string; email: string | null; phone: string | null };
export type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export type AffiliateTotals = {
  pendingMinor: number;
  availableMinor: number;
  onHoldMinor: number;
  reservedMinor: number;
  paidOutMinor: number;
  reversedMinor: number;
  earnedMinor: number;
};

export type Affiliate = {
  _id: string;
  status: AffiliateStatus;
  rateBps: number;
  holdDays: number | null;
  minPayoutMinor: number | null;
  statusReason: string | null;
  statusAt: string | null;
  termsAcceptedAt: string;
  signups: number;
  converted: number;
  createdAt: string | null;
  user: Identity | null;
  totals: AffiliateTotals;
};

export type AffiliateReferral = {
  _id: string;
  code: string;
  via: EnumValue<typeof InvitationKind>;
  review: ReferralReview;
  flags: (AffiliateReferralFlag)[];
  rateBps: number;
  holdDays: number;
  convertedAt: string | null;
  createdAt: string | null;
  referred: Identity | null;
};

export type AffiliateCommission = {
  _id: string;
  referral: string;
  kind: AffiliateCommissionKind;
  state: CommissionState;
  chargeMinor: number;
  baseMinor: number;
  rateBps: number;
  amountMinor: number;
  holdUntil: string;
  reverseReason: AffiliateReverseReason | null;
  createdAt: string | null;
};

export type AffiliatePayout = {
  _id: string;
  affiliate: string;
  kind: AffiliatePayoutKind;
  status: PayoutStatus;
  amountMinor: number;
  reference: string | null;
  rejectReason: string | null;
  paidAt: string | null;
  rejectedAt: string | null;
  createdAt: string | null;
  user: Identity | null;
  handledBy: Identity | null;
  target: { method: AffiliatePayoutMethod; holderName: string; phone: string } | null;
};

export type AffiliateDetail = {
  affiliate: Affiliate;
  effectiveHoldDays: number;
  effectiveMinPayoutMinor: number;
  codes: { _id: string; code: string; label: string | null; active: boolean; createdAt: string | null }[];
  referrals: AffiliateReferral[];
  commissions: AffiliateCommission[];
  payouts: AffiliatePayout[];
};

export type ReviewItem = { affiliate: string; heldMinor: number; referral: AffiliateReferral; affiliateUser: Identity | null };

export type AffiliateProgram = { enabled: boolean; rateBps: number; holdDays: number; minPayoutMinor: number; cookieDays: number; updatedAt: string | null };

export const percentOf = (bps: number) => bps / 100;

const KEY = ["affiliates"] as const;

export function useAffiliates(input: { status: AffiliateStatus | null; search: string; page: number }) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "list", input],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ affiliates: { data: Affiliate[]; counts: Record<AffiliateStatus | "all", number>; pagination: Pagination } }>({
        query: AFFILIATES,
        variables: { input: { status: input.status, search: input.search || null, page: input.page, limit: AFFILIATES_PAGE_SIZE } },
      }).then((data) => data.affiliates),
  });
}

export function useAffiliate(id: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => fetchQuery<{ affiliate: AffiliateDetail }>({ query: AFFILIATE, variables: { id } }).then((data) => data.affiliate),
  });
}

export function useAffiliateReviews(page: number) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "reviews", page],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ affiliateReviews: { data: ReviewItem[]; pagination: Pagination } }>({
        query: AFFILIATE_REVIEWS,
        variables: { input: { page, limit: AFFILIATES_PAGE_SIZE } },
      }).then((data) => data.affiliateReviews),
  });
}

export function useAffiliatePayouts(status: PayoutStatus | null, page: number) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "payouts", status, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ affiliatePayoutsQueue: { data: AffiliatePayout[]; counts: Record<PayoutStatus, number>; pagination: Pagination } }>({
        query: AFFILIATE_PAYOUTS_QUEUE,
        variables: { input: { status, page, limit: AFFILIATES_PAGE_SIZE } },
      }).then((data) => data.affiliatePayoutsQueue),
  });
}

export function useAffiliateProgram() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "program"],
    queryFn: () =>
      fetchQuery<{ affiliateProgramSettings: { program: AffiliateProgram } }>({ query: AFFILIATE_PROGRAM_SETTINGS }).then(
        (data) => data.affiliateProgramSettings.program,
      ),
  });
}

function useAction<V extends Record<string, unknown>>(query: string, name: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: V) => fetchQuery<Record<string, { message: string }>>({ query, variables }).then((data) => data[name]),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export const useSetAffiliateStatus = () =>
  useAction<{ input: { id: string; status: AffiliateStatus; reason: string; forfeit?: boolean } }>(SET_AFFILIATE_STATUS, "setAffiliateStatus");
export const useUpdateAffiliateTerms = () =>
  useAction<{ input: { id: string; rateBps?: number; holdDays?: number | null; minPayoutMinor?: number | null } }>(
    UPDATE_AFFILIATE_TERMS,
    "updateAffiliateTerms",
  );
export const useReverseAffiliateCommission = () => useAction<{ id: string }>(REVERSE_AFFILIATE_COMMISSION, "reverseAffiliateCommission");
export const useDecideAffiliateReferral = () =>
  useAction<{ id: string; decision: "clear" | "rejected" }>(DECIDE_AFFILIATE_REFERRAL, "decideAffiliateReferral");
export const useMarkAffiliatePayoutPaid = () => useAction<{ id: string; reference: string }>(MARK_AFFILIATE_PAYOUT_PAID, "markAffiliatePayoutPaid");
export const useRejectAffiliatePayout = () => useAction<{ id: string; reason: string }>(REJECT_AFFILIATE_PAYOUT, "rejectAffiliatePayout");
export const useSaveAffiliateProgram = () =>
  useAction<{ input: Partial<Omit<AffiliateProgram, "updatedAt">> }>(SAVE_AFFILIATE_PROGRAM, "saveAffiliateProgram");
