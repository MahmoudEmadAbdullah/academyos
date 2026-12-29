"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { Offer, OfferScope } from "@/lib/types/commerce";

import PLATFORM_OFFERS from "../_graphql/queries/platform-offers";
import SAVE_OFFER from "../_graphql/mutations/save-offer";
import DELETE_OFFER from "../_graphql/mutations/delete-offer";

export type SaveOfferInput = {
  offer?: string;
  title: string;
  scope: OfferScope;
  course?: string | null;
  courses?: string[] | null;
  priceMinor: number;
  durationDays: number | null;
  active?: boolean;
  earlyPriceMinor: number | null;
  earlyEndsAt: string | null;
};

export function useOffers() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-offers", subdomain],
    queryFn: () =>
      fetchQuery<{ platformOffers: { offers: Offer[]; currency: string | null } }>({ query: PLATFORM_OFFERS }).then(
        (data) => data.platformOffers,
      ),
  });
}

export function useOfferActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["platform-offers", subdomain] });

  return {
    save: useMutation({
      mutationFn: (input: SaveOfferInput) => fetchQuery({ query: SAVE_OFFER, variables: { input } }),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (offer: string) => fetchQuery({ query: DELETE_OFFER, variables: { offer } }),
      onSuccess,
    }),
  };
}
