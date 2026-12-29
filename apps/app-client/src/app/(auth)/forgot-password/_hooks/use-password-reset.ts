"use client";

import { useMutation } from "@tanstack/react-query";

import { forgotPassword, resetPassword } from "@/lib/apis/auth.api";

export const useForgotPassword = () => useMutation({ mutationFn: forgotPassword });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });
