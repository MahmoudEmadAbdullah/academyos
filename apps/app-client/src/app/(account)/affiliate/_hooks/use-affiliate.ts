"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import CANCEL_AFFILIATE_PAYOUT from "../_graphql/mutations/cancel-affiliate-payout";
import CREATE_AFFILIATE_CODE from "../_graphql/mutations/create-affiliate-code";
import JOIN_AFFILIATE from "../_graphql/mutations/join-affiliate";
import REQUEST_AFFILIATE_PAYOUT from "../_graphql/mutations/request-affiliate-payout";
import SET_AFFILIATE_CODE_ACTIVE from "../_graphql/mutations/set-affiliate-code-active";
import AFFILIATE_ANALYTICS from "../_graphql/queries/affiliate-analytics";
import AFFILIATE_COMMISSIONS from "../_graphql/queries/affiliate-commissions";
import AFFILIATE_PAYOUTS from "../_graphql/queries/affiliate-payouts";
import AFFILIATE_REFERRALS from "../_graphql/queries/affiliate-referrals";
import AFFILIATE_TERMS from "../_graphql/queries/affiliate-terms";
import MY_AFFILIATE from "../_graphql/queries/my-affiliate";
import type {
  AffiliateCommissionKind,
  AffiliateCommissionState,
  AffiliatePayoutKind,
  AffiliatePayoutMethod,
  AffiliatePayoutStatus,
  AffiliateReverseReason,
  AffiliateStatus,
} from "@academyos/constants";
import type { EnumValue, InvitationKind } from "@academyos/enums";

export {
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_PAYOUT_METHODS as PAYOUT_METHODS,
} from "@academyos/constants";

export const AFFILIATE_LIMITS = { codes: 5, label: 40, holderName: 80 } as const;
export const AFFILIATE_PAGE_SIZE = 15;

export type { AffiliateStatus };
export type CommissionState = AffiliateCommissionState;
export type ReferralStatus = "registered" | "converted" | "review";
export type PayoutKind = AffiliatePayoutKind;
export type PayoutStatus = AffiliatePayoutStatus;
export type PayoutMethod = AffiliatePayoutMethod;

export type AffiliateProgram = {
  enabled: boolean;
  rateBps: number;
  holdDays: number;
  minPayoutMinor: number;
  cookieDays: number;
  termsUpdatedAt: string | null;
};

export type PayoutTarget = { method: PayoutMethod; holderName: string; phone: string };

export type AffiliatePayout = {
  _id: string;
  kind: PayoutKind;
  status: PayoutStatus;
  amountMinor: number;
  reference: string | null;
  rejectReason: string | null;
  paidAt: string | null;
  createdAt: string | null;
  target: PayoutTarget | null;
};

export type AffiliateCode = {
  _id: string;
  code: string;
  label: string | null;
  active: boolean;
  clicks: number;
  signups: number;
  converted: number;
  createdAt: string | null;
};

export type AffiliateTotals = {
  pendingMinor: number;
  availableMinor: number;
  onHoldMinor: number;
  reservedMinor: number;
  paidOutMinor: number;
  earnedMinor: number;
};

export type AffiliateDashboard = {
  program: AffiliateProgram;
  affiliate: {
    _id: string;
    status: AffiliateStatus;
    rateBps: number;
    holdDays: number;
    minPayoutMinor: number;
    termsAcceptedAt: string;
    termsOutdated: boolean;
    createdAt: string | null;
  } | null;
  totals: AffiliateTotals | null;
  codes: AffiliateCode[];
  openPayout: AffiliatePayout | null;
  lastPayoutTarget: PayoutTarget | null;
};

export type AffiliateReferral = {
  _id: string;
  name: string;
  code: string;
  via: EnumValue<typeof InvitationKind>;
  status: ReferralStatus;
  commissionMinor: number;
  createdAt: string | null;
  convertedAt: string | null;
};

export type AffiliateCommission = {
  _id: string;
  kind: AffiliateCommissionKind;
  state: CommissionState;
  name: string;
  amountMinor: number;
  rateBps: number;
  holdUntil: string;
  reverseReason: AffiliateReverseReason | null;
  createdAt: string | null;
};

export type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
type Page<T> = { data: T[]; pagination: Pagination };

export type LegalText = { ar: string; en: string };
export type AffiliateTerms = { title: LegalText; lead: LegalText; updatedAt: string; sections: { title: LegalText; body: LegalText }[] };

export const percentOf = (bps: number) => bps / 100;

const KEY = ["affiliate"] as const;

export function useMyAffiliate() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "me"],
    queryFn: () => fetchQuery<{ myAffiliate: AffiliateDashboard }>({ query: MY_AFFILIATE }).then((data) => data.myAffiliate),
  });
}

export function useAffiliateTerms(enabled: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "terms"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchQuery<{ legalPage: { page: AffiliateTerms } }>({ query: AFFILIATE_TERMS, anonymous: true }).then((data) => data.legalPage.page),
  });
}

function usePage<T>(name: "affiliateReferrals" | "affiliateCommissions" | "affiliatePayouts", query: string, page: number, enabled: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, name, page],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<Record<typeof name, Page<T>>>({ query, variables: { input: { page, limit: AFFILIATE_PAGE_SIZE } } }).then((data) => data[name]),
  });
}

export const useAffiliateReferrals = (page: number, enabled = true) =>
  usePage<AffiliateReferral>("affiliateReferrals", AFFILIATE_REFERRALS, page, enabled);
export const useAffiliateCommissions = (page: number, enabled = true) =>
  usePage<AffiliateCommission>("affiliateCommissions", AFFILIATE_COMMISSIONS, page, enabled);
export const useAffiliatePayouts = (page: number, enabled = true) =>
  usePage<AffiliatePayout>("affiliatePayouts", AFFILIATE_PAYOUTS, page, enabled);

export const ANALYTICS_RANGES = [7, 30, 90] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

export type AnalyticsTotals = { clicks: number; signups: number; subscribers: number; earnedMinor: number };

export type AffiliateAnalytics = {
  joined: boolean;
  totals: AnalyticsTotals | null;
  previous: AnalyticsTotals | null;
  series: { days: string[]; clicks: number[]; signups: number[]; subscribers: number[]; earnedMinor: number[] } | null;
  activeCodes: number;
  totalCodes: number;
  codes: { _id: string; code: string; label: string | null; active: boolean; clicks: number; signups: number; subscribers: number; earnedMinor: number }[];
  payouts: { status: PayoutStatus; count: number; amountMinor: number }[];
};

const cairoDay = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

export function useAffiliateAnalytics(days: AnalyticsRange) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "analytics", days],
    placeholderData: keepPreviousData,
    queryFn: () => {
      const now = Date.now();
      const input = { from: cairoDay(new Date(now - (days - 1) * 86_400_000)), to: cairoDay(new Date(now)) };
      return fetchQuery<{ affiliateAnalytics: AffiliateAnalytics }>({ query: AFFILIATE_ANALYTICS, variables: { input } }).then(
        (data) => data.affiliateAnalytics,
      );
    },
  });
}

export function useAffiliateActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: KEY });

  return {
    join: useMutation({
      mutationFn: () => fetchQuery<{ joinAffiliate: { message: string } }>({ query: JOIN_AFFILIATE }).then((data) => data.joinAffiliate),
      onSuccess,
    }),
    createCode: useMutation({
      mutationFn: (input: { code: string; label: string | null }) =>
        fetchQuery<{ createAffiliateCode: { message: string } }>({ query: CREATE_AFFILIATE_CODE, variables: { input } }).then(
          (data) => data.createAffiliateCode,
        ),
      onSuccess,
    }),
    setCodeActive: useMutation({
      mutationFn: (input: { id: string; active: boolean }) =>
        fetchQuery<{ setAffiliateCodeActive: { message: string } }>({ query: SET_AFFILIATE_CODE_ACTIVE, variables: input }).then(
          (data) => data.setAffiliateCodeActive,
        ),
      onSuccess,
    }),
    requestPayout: useMutation({
      mutationFn: (input: { kind: PayoutKind; target?: PayoutTarget | null }) =>
        fetchQuery<{ requestAffiliatePayout: { message: string; payout: AffiliatePayout } }>({
          query: REQUEST_AFFILIATE_PAYOUT,
          variables: { input },
        }).then((data) => data.requestAffiliatePayout),
      onSuccess: () => {
        onSuccess();
        queryClient.invalidateQueries({ queryKey: ["wallet"] });
      },
    }),
    cancelPayout: useMutation({
      mutationFn: (id: string) =>
        fetchQuery<{ cancelAffiliatePayout: { message: string } }>({ query: CANCEL_AFFILIATE_PAYOUT, variables: { id } }).then(
          (data) => data.cancelAffiliatePayout,
        ),
      onSuccess,
    }),
  };
}
