"use client";

import { useMutation } from "@tanstack/react-query";

import { checkIdentifier, resendOtp, verifyOtp } from "@/lib/apis/auth.api";

export const useCheckIdentifier = () =>
  useMutation({ mutationFn: checkIdentifier });

export const useVerifyOtp = () => useMutation({ mutationFn: verifyOtp });

export const useResendOtp = () => useMutation({ mutationFn: resendOtp });
