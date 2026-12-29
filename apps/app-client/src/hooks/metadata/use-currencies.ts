"use client";

import { useQuery } from "@tanstack/react-query";

import { getCurrencies, getCurrencyByCountry } from "@/lib/apis/metadata.api";

export const useCurrencies = () =>
  useQuery({
    queryKey: ["currencies"],
    queryFn: getCurrencies,
    staleTime: 60 * 60 * 1000,
  });

export const useCurrencyByCountry = (country?: string) =>
  useQuery({
    queryKey: ["currency-by-country", country],
    queryFn: () => getCurrencyByCountry(country!),
    enabled: Boolean(country),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
