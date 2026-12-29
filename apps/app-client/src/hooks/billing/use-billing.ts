"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import { useShellQuery } from "@/hooks/core/use-shell-query";
import { shellQueries } from "@/lib/queries/shell-queries";

import ATLAS_CREDITS from "./_graphql/atlas-credits";
import BILLING_GATEWAYS from "./_graphql/billing-gateways";
import BILLING_PLANS from "./_graphql/billing-plans";
import BUY_QUOTA_PACK from "./_graphql/buy-quota-pack";
import CANCEL_TOP_UP_REQUEST from "./_graphql/cancel-top-up-request";
import CREATE_TOP_UP_PROOF_UPLOAD from "./_graphql/create-top-up-proof-upload";
import CREATE_TOP_UP_REQUEST from "./_graphql/create-top-up-request";
import GATEWAY_PAYMENT_QUOTE from "./_graphql/gateway-payment-quote";
import MY_PAYMENT from "./_graphql/my-payment";
import MY_TOP_UP_REQUESTS from "./_graphql/my-top-up-requests";
import PLATFORM_ENTITLEMENTS from "./_graphql/platform-entitlements";
import QUOTA_PACKS from "./_graphql/quota-packs";
import QUOTE_SUBSCRIPTION from "./_graphql/quote-subscription";
import SET_AUTO_RENEW from "./_graphql/set-auto-renew";
import START_GATEWAY_PAYMENT from "./_graphql/start-gateway-payment";
import SUBSCRIBE from "./_graphql/subscribe";
import TRANSFER_METHODS from "./_graphql/transfer-methods";
import WALLET_TRANSACTIONS from "./_graphql/wallet-transactions";
import type {
  AtlasCredits,
  BillingGateway,
  BillingGatewayKey,
  BillingPayment,
  GatewayPaymentQuote,
  BillingPeriod,
  BillingPlan,
  Entitlement,
  PlatformSubscription,
  SubscriptionQuote,
  TopUpRequest,
  TransferMethod,
  WalletTransaction,
  QuotaPack,
} from "./billing.types";

const keys = {
  subscription: (subdomain: string) => shellQueries.subscription(subdomain).queryKey,
  entitlements: (subdomain: string) => ["billing", "entitlements", subdomain] as const,
};

export function usePlatformSubscription() {
  const { subdomain } = usePlatform();
  return useShellQuery(shellQueries.subscription(subdomain), { staleTime: 60_000 });
}

export function usePlatformEntitlements(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: keys.entitlements(subdomain),
    enabled,
    queryFn: () =>
      fetchQuery<{ platformEntitlements: { subscription: PlatformSubscription; entitlements: Entitlement[] } }>({
        query: PLATFORM_ENTITLEMENTS,
      }).then((data) => data.platformEntitlements),
  });
}

export function useBillingPlans() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["billing", "plans"],
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchQuery<{ billingPlans: { plans: BillingPlan[] } }>({ query: BILLING_PLANS, anonymous: true }).then(
        (data) => data.billingPlans.plans,
      ),
  });
}

export function useSubscriptionQuote(choice: { plan: string; period: BillingPeriod } | null, code: string | null = null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["billing", "quote", subdomain, choice?.plan, choice?.period, code],
    enabled: Boolean(choice),
    retry: code ? false : undefined,
    staleTime: 0,
    gcTime: 0,
    queryFn: () =>
      fetchQuery<{ quoteSubscription: { quote: SubscriptionQuote } }>({
        query: QUOTE_SUBSCRIPTION,
        variables: { input: code ? { ...choice, code } : choice },
      }).then((data) => data.quoteSubscription.quote),
  });
}

export function useAtlasCredits(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["billing", "atlas-credits", subdomain],
    enabled,
    staleTime: 60_000,
    queryFn: () => fetchQuery<{ atlasCredits: { credits: AtlasCredits } }>({ query: ATLAS_CREDITS }).then((data) => data.atlasCredits.credits),
  });
}

export function useQuotaPacks(enabled = true) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["billing", "quota-packs"],
    enabled,
    staleTime: 30_000,
    queryFn: () => fetchQuery<{ quotaPacks: { packs: QuotaPack[] } }>({ query: QUOTA_PACKS }).then((data) => data.quotaPacks.packs),
  });
}

export function useBuyQuotaPack() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pack: string) =>
      fetchQuery<{ buyQuotaPack: { entitlement: string; added: number; extra: number; balanceMinor: number } }>({
        query: BUY_QUOTA_PACK,
        variables: { pack },
      }).then((data) => data.buyQuotaPack),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
        queryClient.invalidateQueries({ queryKey: ["wallet"] }),
      ]),
  });
}

export function useSubscriptionActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["billing"] }),
      queryClient.invalidateQueries({ queryKey: ["wallet"] }),
    ]);

  return {
    subscribe: useMutation({
      mutationFn: (input: { plan: string; period: BillingPeriod; code?: string }) =>
        fetchQuery<{ subscribe: { message: string; scheduled: boolean; balanceMinor: number | null } }>({
          query: SUBSCRIBE,
          variables: { input },
        }).then((data) => data.subscribe),
      onSuccess,
    }),
    setAutoRenew: useMutation({
      mutationFn: (enabled: boolean) => fetchQuery({ query: SET_AUTO_RENEW, variables: { enabled } }),
      onSuccess,
    }),
  };
}

export function useWallet() {
  return useShellQuery(shellQueries.wallet());
}

export function useWalletTransactions(page: number, limit = 20) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["wallet", "transactions", page, limit],
    queryFn: () =>
      fetchQuery<{ walletTransactions: { total: number; transactions: WalletTransaction[] } }>({
        query: WALLET_TRANSACTIONS,
        variables: { page, limit },
      }).then((data) => data.walletTransactions),
  });
}

export function useTransferMethods(enabled = true) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["wallet", "methods"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchQuery<{ transferMethods: { methods: TransferMethod[] } }>({ query: TRANSFER_METHODS }).then(
        (data) => data.transferMethods.methods,
      ),
  });
}

export function useTopUpRequests() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["wallet", "top-ups"],
    queryFn: () =>
      fetchQuery<{ myTopUpRequests: { requests: TopUpRequest[] } }>({ query: MY_TOP_UP_REQUESTS }).then(
        (data) => data.myTopUpRequests.requests,
      ),
  });
}

export type TopUpInput = {
  amountMinor: number;
  method: string;
  senderNumber: string;
  reference: string | null;
  proof: File;
  intent: { platform: string; plan: string; period: BillingPeriod; code?: string | null } | null;
};

export function useTopUpActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["wallet"] });

  return {
    create: useMutation({
      mutationFn: async (input: TopUpInput) => {
        const { createTopUpProofUpload: upload } = await fetchQuery<{
          createTopUpProofUpload: { uploadUrl: string; proofKey: string };
        }>({
          query: CREATE_TOP_UP_PROOF_UPLOAD,
          variables: { input: { mimetype: input.proof.type, sizeInBytes: input.proof.size } },
        });

        const put = await fetch(upload.uploadUrl, {
          method: "PUT",
          headers: { "content-type": input.proof.type },
          body: input.proof,
        });
        if (!put.ok) throw new Error("UPLOAD_FAILED");

        return fetchQuery<{ createTopUpRequest: { message: string; request: TopUpRequest } }>({
          query: CREATE_TOP_UP_REQUEST,
          variables: {
            input: {
              amountMinor: input.amountMinor,
              method: input.method,
              senderNumber: input.senderNumber,
              reference: input.reference,
              proofKey: upload.proofKey,
              intent: input.intent,
            },
          },
        }).then((data) => data.createTopUpRequest);
      },
      onSuccess,
    }),
    cancel: useMutation({
      mutationFn: (request: string) => fetchQuery({ query: CANCEL_TOP_UP_REQUEST, variables: { request } }),
      onSuccess,
    }),
  };
}

export function useBillingGateways(enabled = true) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["wallet", "gateways"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchQuery<{ billingGateways: { gateways: BillingGateway[] } }>({ query: BILLING_GATEWAYS }).then(
        (data) => data.billingGateways.gateways,
      ),
  });
}

export type GatewayPaymentInput = {
  gateway: BillingGatewayKey;
  amountMinor?: number | null;
  intent?: { platform: string; plan: string; period: BillingPeriod; code?: string | null } | null;
  pack?: { platform: string; pack: string } | null;
  returnPath?: string | null;
};

export function useGatewayPaymentQuote(input: GatewayPaymentInput | null) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["wallet", "gateway-quote", input],
    enabled: Boolean(input),
    staleTime: 30_000,
    retry: false,
    queryFn: () =>
      fetchQuery<{ gatewayPaymentQuote: { quote: GatewayPaymentQuote } }>({
        query: GATEWAY_PAYMENT_QUOTE,
        variables: { input },
      }).then((data) => data.gatewayPaymentQuote.quote),
  });
}

export function useStartGatewayPayment() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (input: GatewayPaymentInput) =>
      fetchQuery<{ startGatewayPayment: { checkoutUrl: string; payment: BillingPayment } }>({
        query: START_GATEWAY_PAYMENT,
        variables: { input },
      }).then((data) => data.startGatewayPayment),
  });
}

export const PAYMENT_WATCH_MS = 17 * 60_000;

export function useMyPayment(paymentId: string | null) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["wallet", "payment", paymentId],
    enabled: Boolean(paymentId),
    queryFn: async () => {
      const payment = await fetchQuery<{ myPayment: { payment: BillingPayment | null } }>({
        query: MY_PAYMENT,
        variables: { payment: paymentId },
      }).then((data) => data.myPayment.payment);
      if (payment?.settled) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["wallet", "balance"] }),
          queryClient.invalidateQueries({ queryKey: ["wallet", "transactions"] }),
          queryClient.invalidateQueries({ queryKey: ["billing"] }),
        ]);
      }
      return payment;
    },
    refetchInterval: (query) => {
      const payment = query.state.data;
      if (payment === null || payment?.settled) return false;
      const count = query.state.dataUpdateCount;
      return count < 60 ? 2_000 : count < 150 ? 10_000 : false;
    },
    refetchOnWindowFocus: true,
  });
}
