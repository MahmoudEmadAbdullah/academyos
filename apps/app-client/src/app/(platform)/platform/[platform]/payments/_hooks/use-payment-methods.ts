"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PaymentInstallation, PaymentProvider, PaymentProviderKey } from "@/lib/types/commerce";

import PAYMENT_CATALOG from "../_graphql/queries/payment-catalog";
import INSTALL_PAYMENT_PROVIDER from "../_graphql/mutations/install-payment-provider";
import CONFIGURE_PAYMENT_INSTALLATION from "../_graphql/mutations/configure-payment-installation";
import TEST_PAYMENT_INSTALLATION from "../_graphql/mutations/test-payment-installation";
import SET_PAYMENT_INSTALLATION_ENABLED from "../_graphql/mutations/set-payment-installation-enabled";
import UNINSTALL_PAYMENT_INSTALLATION from "../_graphql/mutations/uninstall-payment-installation";
import REORDER_PAYMENT_INSTALLATIONS from "../_graphql/mutations/reorder-payment-installations";

type Catalog = { providers: PaymentProvider[]; secretsReady: boolean };

export function usePaymentCatalog({ enabled = true }: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["payment-catalog", subdomain],
    enabled,
    queryFn: () =>
      fetchQuery<{ paymentCatalog: Catalog }>({ query: PAYMENT_CATALOG }).then((data) => data.paymentCatalog),
  });
}

export function usePaymentActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["payment-catalog", subdomain] }),
      queryClient.invalidateQueries({ queryKey: ["platform-apps", subdomain] }),
    ]);

  return {
    install: useMutation({
      mutationFn: (provider: PaymentProviderKey) =>
        fetchQuery<{ installPaymentProvider: { installation: PaymentInstallation } }>({
          query: INSTALL_PAYMENT_PROVIDER,
          variables: { provider },
        }).then((data) => data.installPaymentProvider.installation),
      onSuccess: invalidate,
    }),
    configure: useMutation({
      mutationFn: (input: { installation: string; label?: string | null; values: { key: string; value: string }[] }) =>
        fetchQuery({ query: CONFIGURE_PAYMENT_INSTALLATION, variables: { input } }),
      onSuccess: invalidate,
    }),
    test: useMutation({
      mutationFn: (installation: string) =>
        fetchQuery<{ testPaymentInstallation: { installation: PaymentInstallation } }>({
          query: TEST_PAYMENT_INSTALLATION,
          variables: { installation },
        }).then((data) => data.testPaymentInstallation.installation),
      onSuccess: invalidate,
    }),
    setEnabled: useMutation({
      mutationFn: ({ installation, enabled }: { installation: string; enabled: boolean }) =>
        fetchQuery({ query: SET_PAYMENT_INSTALLATION_ENABLED, variables: { installation, enabled } }),
      onSuccess: invalidate,
    }),
    uninstall: useMutation({
      mutationFn: (installation: string) => fetchQuery({ query: UNINSTALL_PAYMENT_INSTALLATION, variables: { installation } }),
      onSuccess: invalidate,
    }),
    reorder: useMutation({
      mutationFn: (installations: string[]) =>
        fetchQuery({ query: REORDER_PAYMENT_INSTALLATIONS, variables: { installations } }),
      onSuccess: invalidate,
    }),
  };
}
