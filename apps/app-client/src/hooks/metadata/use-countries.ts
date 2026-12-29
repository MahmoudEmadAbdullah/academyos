"use client";

import { useQuery } from "@tanstack/react-query";

import { getCountries } from "@/lib/apis/metadata.api";

export const useCountries = () =>
  useQuery({
    queryKey: ["countries"],
    queryFn: getCountries,
    staleTime: 60 * 60 * 1000,
  });
