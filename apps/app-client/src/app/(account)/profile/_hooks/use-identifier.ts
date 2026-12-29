"use client";

import { useMutation } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import { resendOtp } from "@/lib/apis/auth.api";
import type { AuthUser, IdentifierType, OtpChallenge } from "@/lib/types/auth";

import ADD_IDENTIFIER from "../_graphql/mutations/add-identifier";
import CONFIRM_IDENTIFIER from "../_graphql/mutations/confirm-identifier";

export function useAddIdentifier() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: {
      identifier: string;
      type: IdentifierType;
      country?: string;
    }) =>
      fetchQuery<{ addIdentifier: OtpChallenge }>({
        query: ADD_IDENTIFIER,
        variables: { input },
      }).then((data) => data.addIdentifier),
  });
}

export function useConfirmIdentifier() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: { token: string; otp: string }) =>
      fetchQuery<{ confirmIdentifier: { success: boolean; user: AuthUser } }>({
        query: CONFIRM_IDENTIFIER,
        variables: { input },
      }).then((data) => data.confirmIdentifier),
  });
}

export const useResendIdentifierOtp = () =>
  useMutation({ mutationFn: resendOtp });
